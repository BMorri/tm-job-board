"""Export the job resources mart to compact JSON for the static site.

Usage: python scripts/export_app_data.py data/tm_job_board.duckdb app/public/data
Writes {"columns": [...], "rows": [[...], ...]} plus a small meta file.
"""
import json
import sys
from datetime import date
from pathlib import Path

import duckdb

db, out = sys.argv[1], Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
con = duckdb.connect(db, read_only=True)

rel = con.sql("""
    select resource, link, category, coverage, scope, states, is_music, resource_type, check_site, notes
    from mart_resources order by resource
""")
rows = rel.fetchall()
(out / "resources.json").write_text(json.dumps({"columns": rel.columns, "rows": rows}, separators=(",", ":")))
(out / "meta.json").write_text(json.dumps({"built": date.today().isoformat(), "resources": len(rows)}))
print(f"resources: {len(rows)} rows")
