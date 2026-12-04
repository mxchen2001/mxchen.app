// Public-ready accomplishments from src/data/accomplishments.yaml.
// That file is generated from the private "Public accomplishments" tab of the
// Accomplishments sheet (see scripts/sync-accomplishments.mjs). The site never reads the sheet.

import { readFileSync } from "fs";
import { join } from "path";
import { parse } from "yaml";

export interface Accomplishment {
  id: string;
  company: string;
  theme: string;
  text: string;
  keywords: string[];
}

export function loadAccomplishments(): Accomplishment[] {
  try {
    const file = readFileSync(join(process.cwd(), "src/data/accomplishments.yaml"), "utf-8");
    const data = parse(file) as { accomplishments?: Accomplishment[] } | null;
    return (data?.accomplishments ?? []).filter((a) => a?.text);
  } catch {
    return [];
  }
}

/** Unique keywords across accomplishments, most used first. */
export function allKeywords(items: Accomplishment[]): string[] {
  const counts = new Map<string, number>();
  for (const a of items) for (const k of a.keywords ?? []) counts.set(k, (counts.get(k) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

/** Accomplishments grouped by theme, in file order. */
export function byTheme(items: Accomplishment[]): [string, Accomplishment[]][] {
  const groups = new Map<string, Accomplishment[]>();
  for (const a of items) {
    const key = a.theme || "Other";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(a);
  }
  return [...groups.entries()];
}

/** Each keyword listed once, under the theme where it is used most. */
export function keywordsByTheme(items: Accomplishment[]): [string, string[]][] {
  const uses = new Map<string, Map<string, number>>();
  const total = new Map<string, number>();
  for (const a of items) {
    const theme = a.theme || "Other";
    for (const k of a.keywords ?? []) {
      if (!uses.has(k)) uses.set(k, new Map());
      const perTheme = uses.get(k)!;
      perTheme.set(theme, (perTheme.get(theme) ?? 0) + 1);
      total.set(k, (total.get(k) ?? 0) + 1);
    }
  }
  const groups = new Map<string, string[]>(byTheme(items).map(([t]) => [t, []]));
  for (const [k, perTheme] of uses) {
    const home = [...perTheme.entries()].sort((x, y) => y[1] - x[1])[0][0];
    groups.get(home)!.push(k);
  }
  for (const ks of groups.values()) ks.sort((x, y) => (total.get(y) ?? 0) - (total.get(x) ?? 0));
  return [...groups.entries()].filter(([, ks]) => ks.length);
}
