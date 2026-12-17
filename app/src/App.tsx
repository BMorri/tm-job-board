import { useEffect, useMemo, useState } from "react";
import { loadResources, type Resource } from "./data";
import { isEmbed, startHeightReporting } from "./embed";
import UsMap, { RAMP, bucketLabels } from "./UsMap";

const DC = "Washington, DC";
const ALL = ""; // "All States": national resources only

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const byName = (a: Resource, b: Resource) => a.resource.localeCompare(b.resource);
// Job boards first, then associations, then directories
const TYPE_ORDER = { "Job board": 0, Association: 1, Directory: 2 } as const;
const byTypeThenName = (a: Resource, b: Resource) => TYPE_ORDER[a.resource_type] - TYPE_ORDER[b.resource_type] || byName(a, b);

function readParams() {
  const p = new URLSearchParams(location.search);
  return { state: p.get("state")?.trim() ?? ALL, musicOnly: p.get("music") === "1" };
}

/** Teach Music job resources: pick a state on the map (or from the list) to see its job boards, plus national ones. */
export default function App() {
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [state, setState] = useState(() => readParams().state);
  const [musicOnly, setMusicOnly] = useState(() => readParams().musicOnly);

  useEffect(() => {
    loadResources().then(setResources);
    startHeightReporting();
  }, []);

  // Keep the URL in step so a view can be linked or embedded (?state=Ohio, ?music=1).
  useEffect(() => {
    const url = new URL(location.href);
    if (state) url.searchParams.set("state", state); else url.searchParams.delete("state");
    if (musicOnly) url.searchParams.set("music", "1"); else url.searchParams.delete("music");
    history.replaceState(null, "", url);
  }, [state, musicOnly]);

  const all = resources ?? [];
  const stateNames = useMemo(() => [...new Set(all.flatMap((r) => r.states))].sort(), [all]);
  const national = useMemo(
    () => all.filter((r) => r.scope === "National" && (!musicOnly || r.is_music)).sort(byTypeThenName),
    [all, musicOnly],
  );

  // State resources: with "Music only", a state with no music resource falls back to its general teaching boards.
  const stateAll = useMemo(() => all.filter((r) => state && r.states.includes(state)).sort(byTypeThenName), [all, state]);
  const stateMusic = stateAll.filter((r) => r.is_music);
  const fellBack = musicOnly && stateMusic.length === 0 && stateAll.length > 0;
  const stateShown = musicOnly && !fellBack ? stateMusic : stateAll;

  // Map shading: number of state-specific resources under the current Music only setting.
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of all) if (!musicOnly || r.is_music) for (const s of r.states) m.set(s, (m.get(s) ?? 0) + 1);
    return m;
  }, [all, musicOnly]);
  const what = musicOnly ? "music resource" : "state resource";
  const countLabel = (n: number) => plural(n, what);

  const pick = (s: string) => {
    setState(s === state ? ALL : s);
    if (s !== state) requestAnimationFrame(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div className={`viz-root${isEmbed ? " embed" : ""}`}>
      <div className="logo-row">
        <img className="logo" src="./brand/teachmusic.png" alt="Teach Music" />
      </div>

      <h1>Music Education Job Resources</h1>
      <p className="intro">
        Click a state on the map, or choose it from the list, to see education job boards specific to that state.
        Choose All States for national job boards that cover every state.
      </p>

      <section className="controls" aria-label="Choose a location">
        <button className={`all-states${state === ALL ? " on" : ""}`} aria-pressed={state === ALL} onClick={() => setState(ALL)}>
          All States
        </button>
        <label className="state-pick">
          <span>State</span>
          <select value={state} onChange={(e) => setState(e.target.value)} disabled={!resources}>
            <option value={ALL}>All States (national resources)</option>
            {stateNames.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="toggle">
          <input type="checkbox" role="switch" checked={musicOnly} onChange={(e) => setMusicOnly(e.target.checked)} />
          <span className="toggle-track" aria-hidden="true"><span className="toggle-thumb" /></span>
          <span>Music only</span>
        </label>
      </section>

      <section className="map-panel">
        <UsMap counts={counts} selected={state} onSelect={pick} dcName={DC} countLabel={countLabel} />
        <div className="legend" aria-hidden="true">
          <span className="legend-title">{musicOnly ? "Music resources" : "State resources"} in each state</span>
          {RAMP.map((c, i) => (
            <span key={c} className="legend-item"><span className="swatch" style={{ background: c }} />{bucketLabels[i]}</span>
          ))}
        </div>
      </section>

      <div id="results" className="results">
        <div className="status" aria-live="polite">
          {!resources && "Loading resources…"}
          {resources && state === ALL && (
            <>Showing {plural(national.length, musicOnly ? "national music resource" : "national resource")} open to teachers in every state. Pick a state to add its own resources.</>
          )}
          {resources && state !== ALL && !fellBack && (
            <>Showing {plural(stateShown.length, musicOnly ? `${state} music resource` : `${state} resource`)} plus {plural(national.length, "national resource")}.</>
          )}
          {resources && state !== ALL && fellBack && (
            <>No {state}-specific music job board is listed yet, so {state}'s general teaching job boards are shown, plus {plural(national.length, "national music resource")}.</>
          )}
        </div>

        {state !== ALL && (
          <Group title={fellBack ? `${state} teaching job boards` : `${state} ${musicOnly ? "music " : ""}resources`} items={stateShown} state={state} />
        )}
        <Group title={state === ALL ? "All States: national resources" : "National resources (open to every state)"} items={national} />

        {resources && !musicOnly && (
          <p className="more-hint">
            Looking for music education specific job boards only?{" "}
            <button className="link-like" onClick={() => setMusicOnly(true)}>Turn on music only</button>
          </p>
        )}
        {resources && musicOnly && (
          <p className="more-hint">
            Looking for general teaching job boards too?{" "}
            <button className="link-like" onClick={() => setMusicOnly(false)}>Turn off music only</button>
          </p>
        )}
      </div>
    </div>
  );
}

function Group({ title, items, state }: { title: string; items: Resource[]; state?: string }) {
  if (!items.length) return null;
  return (
    <section className="group">
      <h2>{title} <span className="group-count">({items.length})</span></h2>
      <div className="cards">
        {items.map((r) => <Card key={`${r.resource}|${r.link}`} r={r} state={state} />)}
      </div>
    </section>
  );
}

function Card({ r, state }: { r: Resource; state?: string }) {
  const others = r.scope === "Multi-state" ? r.states.filter((s) => s !== state) : [];
  return (
    <article className="card">
      <div className="tags">
        <span className="tag type">{r.resource_type}</span>
        {r.is_music && <span className="tag music">Music</span>}
        {r.scope === "Multi-state" && <span className="tag">Multi-state</span>}
      </div>
      <h3>{r.resource}</h3>
      {r.notes && <p className="notes">{r.notes}</p>}
      {others.length > 0 && <p className="notes">Also covers {others.join(", ")}</p>}
      {r.check_site && <p className="check">Association site. Check it for job postings or classifieds.</p>}
      <a className="visit" href={r.link} target="_blank" rel="noreferrer">
        Visit site <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span>
      </a>
    </article>
  );
}
