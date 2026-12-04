#!/usr/bin/env node
// Turns the private "Public accomplishments" tab of the Accomplishments sheet into
// src/data/accomplishments.yaml. Nothing is fetched: download the tab yourself
// (File > Download > CSV) and pass the file, so the sheet never has to be public.
//
//   node scripts/sync-accomplishments.mjs ~/Downloads/Accomplishments-Public.csv
//
// Only rows with "Show on site" = Yes are written, and only ID, theme, bullet and keywords.

import { readFileSync, writeFileSync } from "node:fs";
import { stringify } from "yaml";

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ""));
}

const src = process.argv[2];
if (!src) {
  console.error("usage: node scripts/sync-accomplishments.mjs <Public accomplishments.csv>");
  process.exit(1);
}

const [header, ...rows] = parseCsv(readFileSync(src, "utf-8"));
const col = (name) => header.findIndex((h) => h.trim().toLowerCase() === name);
const idx = { id: col("id"), theme: col("theme"), text: col("public bullet"), keywords: col("keywords"), show: col("show on site") };
if (Object.values(idx).some((i) => i < 0)) {
  console.error(`Expected columns ID, Theme, Public bullet, Keywords, Show on site; got: ${header.join(", ")}`);
  process.exit(1);
}

const clean = (s) => (s ?? "").replace(/\s+/g, " ").trim();
const items = rows
  .filter((r) => clean(r[idx.show]).toLowerCase() === "yes" && clean(r[idx.text]))
  .map((r) => ({
    id: clean(r[idx.id]),
    company: "Roblox",
    theme: clean(r[idx.theme]),
    text: clean(r[idx.text]),
    keywords: clean(r[idx.keywords]).split(",").map((k) => k.trim()).filter(Boolean),
  }));

const out = new URL("../src/data/accomplishments.yaml", import.meta.url);
writeFileSync(
  out,
  "# Public-ready accomplishments shown on mxchen.app (AI-readable files and hidden page text).\n" +
    "# Generated from the private \"Public accomplishments\" tab of the Accomplishments sheet by\n" +
    "# scripts/sync-accomplishments.mjs. Edit the sheet, then re-run the script; don't edit by hand.\n\n" +
    stringify({ accomplishments: items }, { lineWidth: 0 }),
);
console.log(`Wrote ${items.length} accomplishments to src/data/accomplishments.yaml`);
