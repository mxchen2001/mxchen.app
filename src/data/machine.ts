// Machine-readable views of the site data (JSON-LD, llms.txt, llms-full.txt).
// Everything is generated from timeline.yaml so it never drifts from the visible site.

import type { TimelineData, Profile, ProjectItem } from "@/data/loader";
import { normalizeDate, dateYear } from "@/data/utils";
import { type Accomplishment, allKeywords, byTheme, keywordsByTheme } from "@/data/accomplishments";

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

const LINK_LABELS: Record<string, string> = { github: "GitHub", linkedin: "LinkedIn", blog: "Blog", instagram: "Instagram" };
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
      knowsAbout: dedupe([...(p.work_languages ?? []), ...p.skills, ...allKeywords(accomplishments), ...(p.side_project_stack ?? [])]),
      sameAs: sameAs(p),
      ...(p.contact ? { email: p.contact } : {}),
    },
  };
}

// ---------------------------------------------------------------- shared

/** Projects worth an AI's attention: recent ones plus the hardest. The rest stay in the about-me timeline. */
function featuredProjects(data: TimelineData): { project: ProjectItem; school: boolean }[] {
  const cutoff = new Date().getFullYear() - 2;
  const pick = (items: ProjectItem[], school: boolean) =>
    items
      .filter((x) => !x.archived && (Number(dateYear(x.date)) >= cutoff || (x.difficulty ?? 0) >= 4))
      .map((project) => ({ project, school }));
  return [...pick(data.projects, false), ...pick(data.school_projects, true)].sort((a, b) =>
    normalizeDate(b.project.date).localeCompare(normalizeDate(a.project.date)),
  );
}

function projectLine({ project, school }: { project: ProjectItem; school: boolean }): string {
  return `- [${project.name}](${absolute(project.link)}): ${project.desc}${school ? " (university project)" : ""}`;
}

/** One line per organization. Current employer lists each title; earlier ones collapse to a year range. */
function experienceLines(data: TimelineData): string[] {
  const groups = new Map<string, { role: string; start: string; end: string }[]>();
  for (const w of byDateDesc(data.work)) {
    const [rolePart, orgPart] = w.title.split(" @ ");
    const org = (orgPart ?? w.desc.split(" — ")[0]).trim();
    const role = rolePart.trim().replace(/^.+ TA$/, "Teaching Assistant");
    if (!groups.has(org)) groups.set(org, []);
    groups.get(org)!.push({ role, start: w.date, end: w.end });
  }
  return [...groups.entries()].map(([org, roles]) => {
    if (org === data.profile.employer) {
      return `- ${org}: ${roles.map((r) => `${r.role} (${fmtDate(r.start)} – ${fmtDate(r.end)})`).join("; ")}`;
    }
    const years = roles.flatMap((r) => [r.start, r.end]).filter((d) => d !== "present").map(dateYear).sort();
    const range = years[0] === years.at(-1) ? years[0] : `${years[0]}–${years.at(-1)}`;
    return `- ${org}: ${[...new Set(roles.map((r) => r.role))].join(", ")} (${range})`;
  });
}

// ---------------------------------------------------------------- llms.txt

/** Short index per the llms.txt convention (https://llmstxt.org). */
export function buildLlmsTxt(data: TimelineData, accomplishments: Accomplishment[] = []): string {
  const p = data.profile;
  return [
    `# ${displayName(p)}`,
    "",
    `> ${shortDescription(p)}`,
    "",
    "## Profile",
    "",
    `- [Full profile](${SITE_URL}/llms-full.txt): experience, accomplishments, skills, and projects`,
    `- [Website](${SITE_URL}/)`,
    ...Object.entries(p.links ?? {}).map(([k, v]) => `- [${label(k)}](${v})`),
    ...(p.contact ? [`- [Email](mailto:${p.contact})`] : []),
    "",
    ...(accomplishments.length
      ? ["## Selected work", "", ...accomplishments.slice(0, 5).map((a) => `- ${a.text}`), ""]
      : []),
    "## Projects",
    "",
    ...featuredProjects(data).map(projectLine),
    "",
  ].join("\n");
}

/** One Markdown resume an LLM can quote from. Coursework and older projects are left out on purpose. */
export function buildLlmsFullTxt(data: TimelineData, accomplishments: Accomplishment[] = []): string {
  const p = data.profile;
  const out: string[] = [
    `# ${displayName(p)}: ${headline(p)}`,
    "",
    p.summary.trim(),
    "",
    `- Location: ${p.location}`,
    ...(p.work_languages?.length ? [`- Primary languages at work: ${p.work_languages.join(", ")}`] : []),
    ...(p.team ? [`- Team: ${p.team}`] : []),
    `- Education: ${p.education.degree ? `${p.education.degree}, ` : ""}${p.education.school} (${p.education.end})`,
    ...(p.open_to ? [`- Open to: ${p.open_to}`] : []),
    ...(p.contact ? [`- Email: ${p.contact}`] : []),
    ...Object.entries(p.links ?? {}).map(([k, v]) => `- ${label(k)}: ${v}`),
    `- Also known as: ${p.alternate_names.join(", ")}`,
    "",
    "## Experience",
    "",
    ...experienceLines(data),
    "",
  ];

  if (accomplishments.length) {
    const companies = [...new Set(accomplishments.map((a) => a.company).filter(Boolean))];
    out.push(`## Selected accomplishments${companies.length === 1 ? ` (${companies[0]})` : ""}`, "");
    for (const [theme, items] of byTheme(accomplishments)) {
      out.push(`### ${theme}`, "", ...items.map((a) => `- ${a.text}`), "");
    }
    out.push("## Keywords from work", "");
    for (const [theme, keywords] of keywordsByTheme(accomplishments)) out.push(`- ${theme}: ${keywords.join(", ")}`);
    out.push("");
  }

  out.push("## Skills", "", ...p.skills.map((s) => `- ${s}`), "");
  if (p.background?.length) out.push(`Background: ${p.background.join("; ")}.`, "");
  if (p.side_project_stack?.length) out.push(`Side projects also use ${p.side_project_stack.join(", ")}.`, "");

  out.push("## Projects", "", ...featuredProjects(data).map(projectLine), "");
  out.push(`Last updated ${new Date().toISOString().slice(0, 10)} from ${SITE_URL}.`, "");

  return out.join("\n");
}
