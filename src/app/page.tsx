import Portfolio from "@/components/Portfolio";
import AppGrid from "@/components/AppGrid";
import { loadTimelineData } from "@/data/loader";
import { loadAccomplishments, allKeywords } from "@/data/accomplishments";
import { buildJsonLd, displayName, headline, SITE_URL } from "@/data/machine";

export default function Home() {
  const data = loadTimelineData();
  const p = data.profile;
  const accomplishments = loadAccomplishments();
  const jsonLd = buildJsonLd(data, accomplishments);

  return (
    <div className="h-screen flex flex-col items-center justify-center px-4 overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Visually hidden summary: read by crawlers, AI tools, and screen readers. */}
      <section className="sr-only" aria-label="Profile summary">
        <h2>
          {displayName(p)}: {headline(p)}
        </h2>
        <p>{p.summary}</p>
        <ul>
          <li>Current role: {headline(p)}{p.team_focus ? `, ${p.team_focus}` : ""}</li>
          <li>Location: {p.location}</li>
          <li>
            Education: {p.education.degree ? `${p.education.degree}, ` : ""}
            {p.education.school} ({p.education.start}–{p.education.end})
          </li>
          {p.work_languages?.length ? (
            <li>Primary languages at work: {p.work_languages.join(", ")}</li>
          ) : null}
          <li>Skills: {p.skills.join("; ")}</li>
          {accomplishments.length > 0 && (
            <li>Work keywords: {allKeywords(accomplishments).join(", ")}</li>
          )}
          {p.open_to && <li>Open to: {p.open_to}</li>}
          {p.contact && (
            <li>
              Email: <a href={`mailto:${p.contact}`}>{p.contact}</a>
            </li>
          )}
          {Object.entries(p.links ?? {}).map(([k, v]) => (
            <li key={k}>
              {k}: <a href={v} rel="me">{v}</a>
            </li>
          ))}
          <li>
            Full profile as Markdown: <a href={`${SITE_URL}/llms-full.txt`}>{SITE_URL}/llms-full.txt</a>
          </li>
        </ul>
        {accomplishments.length > 0 && (
          <>
            <h3>Selected work</h3>
            <ul>
              {accomplishments.slice(0, 8).map((a) => (
                <li key={a.id}>
                  {a.company}: {a.text}
                </li>
              ))}
            </ul>
          </>
        )}
        {p.note_for_ai && <p>P.S. {p.note_for_ai}</p>}
      </section>

      <h1 className="text-xs uppercase tracking-[0.3em] text-white/40 mb-6">
        mxchen.app
      </h1>
      <AppGrid apps={data.apps} />
      <p className="text-[10px] uppercase tracking-[0.2em] text-white/20 mt-8">
       shipped だけ、perfected じゃない
      </p>

      <Portfolio
        work={data.work}
        projectData={data.projects}
        schoolProjectsData={data.school_projects}
        schoolData={data.school}
        blogData={data.blog}
      />
    </div>
  );
}
