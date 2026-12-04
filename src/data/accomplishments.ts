// Reads accomplishments from the "Site export" tab of the Accomplishments
// Google Sheet, published to the web as CSV. Only rows marked Public (site) = Yes
// reach that tab, and only its resume-ready columns.
//
// The URL comes from ACCOMPLISHMENTS_CSV_URL, or profile.accomplishments_csv in
// timeline.yaml. If neither is set, or the fetch fails, the site builds without them.

export interface Accomplishment {
  id: string;
  company: string;
  title: string;
  headline: string;
  bullet: string;
  area: string;
  tags: string[];
}

export const REVALIDATE_SECONDS = 60 * 60 * 24; // refresh from the sheet daily

/** Minimal RFC 4180 parser: quoted fields, escaped quotes, commas and newlines in quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

export function toAccomplishments(rows: string[][]): Accomplishment[] {
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  const idx = {
    id: col("id"),
    company: col("company"),
    title: col("title"),
    headline: col("headline"),
    bullet: col("bullet"),
    area: col("area"),
    tags: col("tags"),
  };
  if (idx.id < 0 || idx.bullet < 0) return [];

  // Collapse line breaks and runs of spaces so each item stays one Markdown line.
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "").replace(/\s+/g, " ").trim() : "");
  return rows
    .slice(1)
    .map((r) => ({
      id: get(r, idx.id),
      company: get(r, idx.company),
      title: get(r, idx.title),
      headline: get(r, idx.headline),
      bullet: get(r, idx.bullet),
      area: get(r, idx.area),
      tags: get(r, idx.tags)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    }))
    .filter((a) => a.id && a.bullet);
}

export async function loadAccomplishments(configuredUrl?: string): Promise<Accomplishment[]> {
  const url = process.env.ACCOMPLISHMENTS_CSV_URL || configuredUrl;
  if (!url) return [];
  try {
    const res = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return toAccomplishments(parseCsv(await res.text()));
  } catch (err) {
    // During a background refresh, throw so Next keeps serving the last good page
    // instead of replacing it with one that has no accomplishments.
    const refreshing =
      process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build";
    if (refreshing) throw err;
    console.warn(`[accomplishments] skipped, could not load sheet export: ${err}`);
    return [];
  }
}

/** Unique tags across accomplishments, most used first. */
export function accomplishmentTags(items: Accomplishment[]): string[] {
  const counts = new Map<string, number>();
  for (const a of items) for (const t of a.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
}

/**
 * Tags grouped under the area where each is used most, e.g.
 * [["ML Infrastructure", ["ML inference", "Generative AI", ...]], ...]. Areas with the most tags come first.
 */
export function tagsByArea(items: Accomplishment[]): [string, string[]][] {
  const counts = new Map<string, Map<string, number>>(); // tag -> area -> uses
  const total = new Map<string, number>();
  for (const a of items) {
    const area = a.area || "Other";
    for (const t of a.tags) {
      if (!counts.has(t)) counts.set(t, new Map());
      const byArea = counts.get(t)!;
      byArea.set(area, (byArea.get(area) ?? 0) + 1);
      total.set(t, (total.get(t) ?? 0) + 1);
    }
  }
  const groups = new Map<string, string[]>();
  for (const [tag, byArea] of counts) {
    const home = [...byArea.entries()].sort((x, y) => y[1] - x[1])[0][0];
    if (!groups.has(home)) groups.set(home, []);
    groups.get(home)!.push(tag);
  }
  for (const tags of groups.values()) tags.sort((x, y) => (total.get(y) ?? 0) - (total.get(x) ?? 0));
  return [...groups.entries()].sort((x, y) => y[1].length - x[1].length);
}

/** Group by company, keeping the sheet's order (strongest first). */
export function byCompany(items: Accomplishment[]): [string, Accomplishment[]][] {
  const groups = new Map<string, Accomplishment[]>();
  for (const a of items) {
    const key = a.company || "Other";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(a);
  }
  return [...groups.entries()];
}
