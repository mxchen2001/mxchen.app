// Machine-readable views of the site data (JSON-LD, llms.txt, llms-full.txt).
// Everything is generated from timeline.yaml so it never drifts from the visible site.

import type { TimelineData, Profile, ProjectItem } from "@/data/loader";
import { normalizeDate } from "@/data/utils";
import { type Accomplishment, accomplishmentTags, byCompany } from "@/data/accomplishments";

export const SITE_URL = "https://www.mxchen.app";
export const OG_IMAGE =
  "https://raw.githubusercontent.com/mxchen2001/mind-palace/master/Assets/xigechen.png";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function displayName(p: Profile): string {
  return p.goes_by ? `${p.given_name} "${p.goes_by}" ${p.family_name}` : p.name;
}

export function headline(p: Profile): string {
  return `${p.job_title} at ${p.employer}`;
}

/** One-line description used for <meta name="description"> and llms.txt. */
export function shortDescription(p: Profile): string {
  const focus = p.team_focus ? ` (${p.team_focus})` : "";
  return `${displayName(p)}: ${headline(p)}${focus}, ${p.location}. ${p.education.short ?? p.education.school}. Side projects in LLM tooling, web apps, and systems.`;
}

function fmtDate(d: string): string {
  if (d === "present") return "Present";
  const [y, m] = d.split("-");
  return m ? `${MONTHS[parseInt(m, 10) - 1]} ${y}` : y;
}

function byDateDesc<T extends { date: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => normalizeDate(b.date).localeCompare(normalizeDate(a.date)));
}

function absolute(url: string): string {
  return url.startsWith("/") ? `${SITE_URL}${url}` : url;
}

/** Tech used across projects, most frequent first. */
export function techStack(data: TimelineData): string[] {
  const counts = new Map<string, number>();
  for (const p of [...data.projects, ...data.school_projects]) {
    for (const k of p.keywords ?? []) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

const LINK_LABELS: Record<string, string> = { github: "GitHub", linkedin: "LinkedIn", blog: "Blog" };
const label = (k: string) => LINK_LABELS[k] ?? k[0].toUpperCase() + k.slice(1);

function dedupe(items: string[]): string[] {
  const seen = new Set<string>();
  return items.filter((x) => {
    const k = x.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function sameAs(p: Profile): string[] {
  return Object.values(p.links ?? {}).filter(Boolean);
}

// ---------------------------------------------------------------- JSON-LD

export function buildJsonLd(data: TimelineData, accomplishments: Accomplishment[] = []) {
  const p = data.profile;
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${SITE_URL}/`,
    dateModified: new Date().toISOString(),
    mainEntity: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: p.name,
      alternateName: p.alternate_names,
      givenName: p.given_name,
      familyName: p.family_name,
      url: `${SITE_URL}/`,
      image: OG_IMAGE,
      description: p.summary,
      jobTitle: p.job_title,
      worksFor: {
        "@type": "Organization",
        name: p.employer,
        ...(p.employer_url ? { url: p.employer_url } : {}),
      },
      homeLocation: { "@type": "Place", name: p.location },
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: p.education.school,
        ...(p.education.school_url ? { url: p.education.school_url } : {}),
      },
      knowsAbout: dedupe([...p.skills, ...accomplishmentTags(accomplishments), ...techStack(data)]),
      sameAs: sameAs(p),
      ...(p.contact ? { email: p.contact } : {}),
    },
  };
}

// ---------------------------------------------------------------- llms.txt

function projectLine(pr: ProjectItem): string {
  const tech = pr.keywords?.length ? ` (${pr.keywords.join(", ")})` : "";
  const archived = pr.archived ? " [archived]" : "";
  return `- [${pr.name}](${absolute(pr.link)}): ${pr.desc}${tech}${archived}`;
}

/** Short index per the llms.txt convention (https://llmstxt.org). */
export function buildLlmsTxt(data: TimelineData, accomplishments: Accomplishment[] = []): string {
  const p = data.profile;
  const active = byDateDesc(data.projects.filter((x) => !x.archived));
  const lines = [
    `# ${displayName(p)}`,
    "",
    `> ${shortDescription(p)}`,
    "",
    p.summary.trim(),
    "",
    "## Profile",
    "",
    `- [Full profile](${SITE_URL}/llms-full.txt): experience${accomplishments.length ? `, ${accomplishments.length} selected accomplishments` : ""}, skills, projects, education, and coursework in one Markdown file`,
    `- [Website](${SITE_URL}/): personal homepage`,
    ...Object.entries(p.links ?? {}).map(([k, v]) => `- [${label(k)}](${v})`),
    "",
    ...(accomplishments.length
      ? [
          "## Selected work",
          "",
          ...accomplishments.slice(0, 6).map((a) => `- [${a.headline || a.id}](${SITE_URL}/llms-full.txt): ${a.bullet}`),
          "",
        ]
      : []),
    "## Projects",
    "",
    ...active.map(projectLine),
    "",
    "## Optional",
    "",
    ...byDateDesc(data.school_projects).map(projectLine),
    "",
  ];
  return lines.join("\n");
}

/** Everything in one Markdown document: a resume an LLM can quote from. */
export function buildLlmsFullTxt(data: TimelineData, accomplishments: Accomplishment[] = []): string {
  const p = data.profile;
  const out: string[] = [];
  const push = (...l: string[]) => out.push(...l);

  push(
    `# ${displayName(p)}: ${headline(p)}`,
    "",
    `Plain-text profile of ${displayName(p)}, generated from ${SITE_URL}. Last updated ${new Date().toISOString().slice(0, 10)}.`,
    "",
    "## Summary",
    "",
    p.summary.trim(),
    "",
    "## At a glance",
    "",
    `- Name: ${p.name} (goes by ${p.goes_by ?? p.given_name}). Also known as: ${p.alternate_names.join(", ")}`,
    `- Current role: ${headline(p)}${p.team_focus ? `, ${p.team_focus}` : ""}`,
    `- Location: ${p.location}`,
    `- Education: ${p.education.degree ? `${p.education.degree}, ` : ""}${p.education.school} (${p.education.start}–${p.education.end})`,
    ...(p.open_to ? [`- Open to: ${p.open_to}`] : []),
    ...(p.contact ? [`- Contact: ${p.contact}`] : []),
    ...Object.entries(p.links ?? {}).map(([k, v]) => `- ${label(k)}: ${v}`),
    "",
    "## Experience",
    "",
  );

  for (const w of byDateDesc(data.work)) {
    push(`- ${w.title}, ${w.desc} (${fmtDate(w.date)} – ${fmtDate(w.end)})`);
  }

  if (accomplishments.length) {
    push("", "## Selected accomplishments", "");
    for (const [company, items] of byCompany(accomplishments)) {
      push(`### ${company}`, "");
      for (const a of items) {
        const meta = [a.area, ...a.tags].filter(Boolean).join(", ");
        push(`- **${a.headline.replace(/\.$/, "")}.** ${a.bullet}${meta ? ` _(${meta})_` : ""}`);
      }
      push("");
    }
  } else {
    push("");
  }

  push("## Skills", "", ...p.skills.map((s) => `- ${s}`), "");
  const workTags = accomplishmentTags(accomplishments);
  if (workTags.length) push(`Used at work: ${workTags.join(", ")}.`, "");
  push(`Technologies used in projects: ${techStack(data).join(", ")}.`, "");

  push("## Personal projects", "", ...byDateDesc(data.projects).map((pr) => `${projectLine(pr)} (${fmtDate(pr.date)})`), "");

  push("## University projects", "", ...byDateDesc(data.school_projects).map((pr) => `${projectLine(pr)} (${fmtDate(pr.date)})`), "");

  push(
    "## Education",
    "",
    `${p.education.degree ? `${p.education.degree}, ` : ""}${p.education.school}, ${p.education.start}–${p.education.end}.`,
    "",
    "Selected coursework:",
    "",
  );
  for (const s of byDateDesc(data.school)) {
    push(`- ${s.semester}: ${s.classes.map((c) => `${c.name} (${c.code})`).join("; ")}`);
  }
  push("");

  return out.join("\n");
}
