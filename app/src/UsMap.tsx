import { useMemo, useState } from "react";
import { geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, Geometry } from "geojson";
import us from "us-atlas/states-albers-10m.json";

/** Sequential ramp (one hue, light to dark) in Teach Music navy. Index = bucket. */
export const RAMP = ["#e9edf4", "#bfcde3", "#8aa3cb", "#5574aa", "#1c3772"];
export const bucketLabels = ["0", "1", "2", "3", "4+"];
const bucket = (n: number) => Math.min(n, 4);

type StateFeature = Feature<Geometry, { name: string }>;
const topo = us as unknown as Topology<{ states: GeometryCollection<{ name: string }> }>;
const features = (feature(topo, topo.objects.states) as unknown as { features: StateFeature[] }).features;
const path = geoPath(); // states-albers-10m is pre-projected to a 975 x 610 canvas
const DC = "District of Columbia";

type Props = {
  counts: Map<string, number>;
  selected: string;
  onSelect: (state: string) => void;
  /** Name the app uses for DC (the map file calls it "District of Columbia"). */
  dcName: string;
  countLabel: (n: number) => string;
};

export default function UsMap({ counts, selected, onSelect, dcName, countLabel }: Props) {
  const [hover, setHover] = useState<{ name: string; x: number; y: number } | null>(null);
  const shapes = useMemo(
    () => features.map((f) => ({ name: f.properties.name === DC ? dcName : f.properties.name, d: path(f) ?? "", c: path.centroid(f) })),
    [dcName],
  );
  const dc = shapes.find((s) => s.name === dcName);
  const fill = (name: string) => RAMP[bucket(counts.get(name) ?? 0)];
  const ink = (name: string) => (bucket(counts.get(name) ?? 0) >= 3 ? "#fff" : "#111");

  const shapeProps = (name: string) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": `${name}: ${countLabel(counts.get(name) ?? 0)}`,
    "aria-pressed": selected === name,
    onClick: () => onSelect(name),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(name); }
    },
    onMouseMove: (e: React.MouseEvent) => {
      const box = (e.currentTarget.closest(".map-wrap") as HTMLElement).getBoundingClientRect();
      setHover({ name, x: e.clientX - box.left, y: e.clientY - box.top });
    },
    onMouseLeave: () => setHover(null),
  });

  return (
    <div className="map-wrap">
      <svg viewBox="0 0 975 610" className="us-map" aria-label="Map of the United States. Choose a state to see its job resources.">
        {shapes.map((s) => (
          <path key={s.name} d={s.d} fill={fill(s.name)}
            className={`state${selected === s.name ? " selected" : ""}`} {...shapeProps(s.name)} />
        ))}
        {/* Selected state drawn again on top so its outline isn't hidden by neighbors */}
        {shapes.filter((s) => s.name === selected).map((s) => (
          <path key="sel" d={s.d} className="state-outline" pointerEvents="none" />
        ))}
        {dc && (
          <g className={`dc${selected === dcName ? " selected" : ""}`} {...shapeProps(dcName)}>
            <line x1={dc.c[0]} y1={dc.c[1]} x2={dc.c[0] + 38} y2={dc.c[1] + 22} stroke="#555" strokeWidth={1} />
            <circle cx={dc.c[0] + 46} cy={dc.c[1] + 27} r={14} fill="transparent" />
            <circle cx={dc.c[0] + 46} cy={dc.c[1] + 27} r={8} fill={fill(dcName)} className="dc-dot" />
            <text x={dc.c[0] + 58} y={dc.c[1] + 32} className="dc-label">DC</text>
          </g>
        )}
        {/* Small eastern states get no labels; the dropdown and tooltip cover them */}
        {shapes.filter((s) => !SMALL.has(s.name) && s.name !== dcName).map((s) => (
          <text key={`l-${s.name}`} x={s.c[0]} y={s.c[1]} className="state-label" fill={ink(s.name)} pointerEvents="none">
            {ABBR[s.name] ?? ""}
          </text>
        ))}
      </svg>
      {hover && (
        <div className="map-tip" style={{ left: hover.x, top: hover.y }}>
          <strong>{hover.name}</strong>
          <span>{countLabel(counts.get(hover.name) ?? 0)}</span>
        </div>
      )}
    </div>
  );
}

const SMALL = new Set(["Vermont", "New Hampshire", "Massachusetts", "Rhode Island", "Connecticut", "New Jersey", "Delaware", "Maryland"]);
const ABBR: Record<string, string> = {
  Alabama: "AL", Alaska: "AK", Arizona: "AZ", Arkansas: "AR", California: "CA", Colorado: "CO", Connecticut: "CT",
  Delaware: "DE", Florida: "FL", Georgia: "GA", Hawaii: "HI", Idaho: "ID", Illinois: "IL", Indiana: "IN", Iowa: "IA",
  Kansas: "KS", Kentucky: "KY", Louisiana: "LA", Maine: "ME", Maryland: "MD", Massachusetts: "MA", Michigan: "MI",
  Minnesota: "MN", Mississippi: "MS", Missouri: "MO", Montana: "MT", Nebraska: "NE", Nevada: "NV", "New Hampshire": "NH",
  "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH",
  Oklahoma: "OK", Oregon: "OR", Pennsylvania: "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD",
  Tennessee: "TN", Texas: "TX", Utah: "UT", Vermont: "VT", Virginia: "VA", Washington: "WA", "West Virginia": "WV",
  Wisconsin: "WI", Wyoming: "WY",
};
