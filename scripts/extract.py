"""Stage the TeachMusic teacher job resources workbook to parquet.

Usage: python scripts/extract.py data/raw/job_resources.xlsx data/staged
Source: "teacher_job_resources_all_states_and_music.xlsx" from Laura Bottei (Music for All), Dec 2026.
Tabs: "All Resources" (every resource), "State Resources" and "Music Resources" (subsets of All Resources).
Every tab is staged with its name so the models can tell which resources the Music tab lists.
"""
import sys
from pathlib import Path

import openpyxl
import pandas as pd

COLUMNS = {
    "Resource": "resource",
    "Link": "link",
    "Category": "category",
    "State / Coverage": "coverage",
    "Notes": "notes",
}
TABS = ["All Resources", "State Resources", "Music Resources"]

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
wb = openpyxl.load_workbook(src)

records = []
for tab in TABS:
    if tab not in wb.sheetnames:
        sys.exit(f"Source is missing the {tab!r} tab")
    ws = wb[tab]
    header = [c.value for c in ws[1]]
    missing = [h for h in COLUMNS if h not in header]
    if missing:
        sys.exit(f"{tab}: missing expected columns {missing}")
    idx = {COLUMNS[h]: header.index(h) for h in COLUMNS}
    for row in ws.iter_rows(min_row=2):
        rec = {name: row[i].value for name, i in idx.items()}
        if not rec["resource"]:
            continue
        link_cell = row[idx["link"]]
        rec["link_target"] = link_cell.hyperlink.target if link_cell.hyperlink else None
        rec["source_tab"] = tab
        rec["source_row"] = row[0].row
        records.append(rec)

df = pd.DataFrame(records).astype({c: "string" for c in [*COLUMNS.values(), "link_target", "source_tab"]})
df.to_parquet(out / "resources.parquet", index=False)
for tab, n in df.groupby("source_tab").size().items():
    print(f"{tab}: {n} rows")
print(f"-> {out / 'resources.parquet'}")
