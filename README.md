# TeachMusic music education job resources

A static, embeddable dashboard of teacher job boards and job-search resources by state. Click a state on the US map
(or choose it from the list) to see that state's resources plus the national ones; **All States** shows the national
job boards only. **Music only** (off by default; a toggle and a footer link turn it on) limits the list to music-specific boards and music education
associations. Same pattern as the mentoring dashboard (dbt + DuckDB pipeline, React front end on Cloudflare).

## Pipeline

```
data/raw/job_resources.xlsx           # Laura Bottei's workbook (gitignored)
  -> scripts/extract.py               # all three tabs -> data/staged/resources.parquet
  -> dbt (DuckDB)                     # stg_resources -> int_resource_states, int_resources_clean -> mart_resources
  -> scripts/export_app_data.py       # mart -> app/public/data/resources.json (committed)
  -> app/ (Vite + React)              # US map (us-atlas + d3-geo), cards
```

```bash
pip install dbt-core dbt-duckdb duckdb pandas pyarrow openpyxl
python scripts/extract.py data/raw/job_resources.xlsx data/staged
cd dbt && dbt build --profiles-dir . && cd ..
python scripts/export_app_data.py data/tm_job_board.duckdb app/public/data
cd app && npm install && npm run dev
```

To update the data: save the new workbook to `data/raw/job_resources.xlsx`, rerun the three steps, and commit
`app/public/data/`. Pushing to `main` redeploys. If rows were added, `tests/source_row_counts.sql` fails on purpose:
check the new rows, then update the counts.

## Data model

`All Resources` holds every row of the other two tabs (a test checks this), so it is the only list the app uses.
The Music tab is read only to flag music resources.

| Field | How it's built |
|---|---|
| `scope` | **National** when coverage is a label in `seeds/national_coverage.csv` (US, Nationwide, All states, 50 states, 50 states + DC, Most states); **Multi-state** when coverage names several states; otherwise **State** |
| `states` | Coverage split on `,` `+` `/` `&` "and" and matched to `seeds/us_states.csv`, so "Maine + New Hampshire" shows under both. "Primarily California" counts as California; "Washington, DC" is one place. Every token must match a state (test) |
| `is_music` | On the Music Resources tab, or "music" in the category or name |
| `resource_type` | Job board, Association (state MEAs, ACDA, ASTA, NEA) or Directory |
| `check_site` | Association sites where a jobs page is not confirmed; the card says to check the site for postings |

**Data fixes** (the staged source is untouched):
- Wisconsin Music Educators Association linked to wmea.org, which is the Washington MEA. `seeds/source_corrections.csv`
  points it to wsmamusic.org (the Wisconsin School Music Association family, which includes WMEA).
- Three duplicates removed (same link and coverage, first row kept): EDJOIN ("Primarily California" copy of EdJoin),
  NYSUT Regional Job Search, and Texas Education Service Centers. 105 rows -> 102 resources.
- TeachMusic Job Board removed (`seeds/source_exclusions.csv`): it is being sunsetted and this dashboard replaces it. 101 resources shown.
- The note "Association website; job board not confirmed" is replaced by the card's "check the site" line.

With **Music only** on, 22 states and DC have no music-specific resource yet; those states show their general teaching
job boards with a note instead of an empty list.

## Cloudflare

Same as the mentoring dashboard. As a Worker (static assets): connect the repo under Workers, root directory `/`,
build command `cd app && npm ci && npm run build`, deploy command `npx wrangler deploy` (reads `wrangler.jsonc`).
Or as Pages: root directory `app`, build command `npm run build`, output `dist`. `app/.node-version` pins Node 22.
`app/public/_headers` allows framing on any domain.

## Embedding

`?embed=1` trims the outer padding for iframes. `?state=Ohio` preselects a state (`?state=Washington%2C%20DC` for DC).
`?music=1` starts with Music only on (`?music=0` still works and means off, the default). Basic embed (also in `EMBED.html`):

```html
<iframe id="tm-jobs" src="https://tm-job-board.bobm-0f2.workers.dev/?embed=1" title="Music Education Job Resources"
        style="width:100%;height:1400px;border:0" loading="lazy"></iframe>
<script>
  window.addEventListener("message", function (e) {
    if (e.data && e.data.type === "tm-job-board:height")
      document.getElementById("tm-jobs").style.height = e.data.height + "px";
  });
</script>
```

The map is keyboard accessible (Tab to a state, Enter to choose it), and the state list does the same job. Cards drop
to two columns below 1000px and one below 560px.
