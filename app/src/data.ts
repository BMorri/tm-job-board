export type Resource = {
  resource: string;
  link: string;
  category: string | null;
  coverage: string | null;
  scope: "National" | "Multi-state" | "State";
  /** States this resource appears under; empty for national resources. */
  states: string[];
  is_music: boolean;
  resource_type: "Job board" | "Association" | "Directory";
  /** Association site where a jobs page is not confirmed. */
  check_site: boolean;
  notes: string | null;
};

export async function loadResources(): Promise<Resource[]> {
  const res = await fetch("./data/resources.json");
  const { columns, rows } = (await res.json()) as { columns: string[]; rows: unknown[][] };
  return rows.map((r) => Object.fromEntries(columns.map((c, i) => [c, r[i]])) as Resource);
}
