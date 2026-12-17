# Context for Claude sessions

- Live: https://tm-job-board.bobm-0f2.workers.dev (Cloudflare Worker, Git-connected; every push to main redeploys).

Music Education Job Resources dashboard for Teach Music (Music for All), replacing the sunsetted TeachMusic Job Board
page. Owner: Bob Morrison. Requested by Laura Bottei (Music for All), Dec 2026. Same stack and steps as
bmorri/tm-mentoring-dashboard (public; read it for conventions).

- Source: Laura's xlsx "teacher_job_resources_all_states_and_music.xlsx" (tabs All Resources, State Resources,
  Music Resources). Save it to data/raw/job_resources.xlsx, run the pipeline in README.md, commit app/public/data/.
- Requirements from Laura: a choice for every state plus an "All States" option for national boards; multi-state
  (not national) links appear on each covered state; display only, no submissions. Map approved as long as the
  All States button stays.
- Bob's decisions (2026-12-15): fix data issues in the pipeline; Teach Music branding. Dec 16: per Laura, Music only is OFF by default
  (few music-only options; show everything first), intro text and footer toggle text reworded by her.
- Originally (2026-12-15) Music only was on by default.
- With Music only on, a state with no music resource shows its general teaching boards (with a note) instead of nothing.
- Must stay embeddable (iframe snippet in README; ?embed=1, ?state=, ?music=1).
