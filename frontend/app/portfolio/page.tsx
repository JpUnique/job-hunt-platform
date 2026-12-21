import { loadProfile } from "@/lib/data";
export const dynamic = "force-dynamic";

export const metadata = { title: "Johnpaul Nwaekwu, full-stack engineer" };

const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** Public portfolio, generated from the same profile as the CV so the two never disagree. */
export default function Portfolio() {
  const p = loadProfile();
  return (
    <div className="pf">
      <header className="pf-hero">
        <div className="pf-wrap">
          <h1 className="pf-name">{p.name}</h1>
          <p className="pf-lead">{p.summary.text}</p>
          <div className="pf-links">
            <a className="btn" href={`mailto:${p.email}`}>Email me</a>
            {p.links.map((l) => <a key={l.url} className="btn ghost" href={l.url} target="_blank" rel="noreferrer">{host(l.label)}</a>)}
          </div>
          <p className="quiet small" style={{ marginTop: 16 }}>{p.location} · open to remote roles</p>
        </div>
      </header>

      <main className="pf-wrap">
        {p.projects.length > 0 && (
          <section className="pf-section">
            <h2>Selected work</h2>
            {p.projects.map((x) => (
              <article key={x.id} className="pf-project">
                <h3>{x.name}</h3>
                <p className="quiet">{x.tagline}</p>
                {x.media.map((m) => m.kind === "image"
                  ? <img key={m.src} src={m.src} alt={m.alt} />
                  : <video key={m.src} src={m.src} controls />)}
                {x.problem && <p style={{ marginTop: 12 }}>{x.problem}</p>}
                {x.built.length > 0 && <><b>What I built</b><ul>{x.built.map((b) => <li key={b}>{b}</li>)}</ul></>}
                {x.outcomes.length > 0 && <div className="mt"><b>Results</b><ul>{x.outcomes.map((o) => <li key={o}>{o}</li>)}</ul></div>}
                <div className="mt">{x.stack.map((s) => <span key={s} className="chip">{s}</span>)}</div>
                {x.links.length > 0 && <div className="row mt">{x.links.map((l) => <a key={l.url} className="btn ghost sm" href={l.url}>{l.label}</a>)}</div>}
              </article>
            ))}
          </section>
        )}

        <section className="pf-section">
          <h2>Experience</h2>
          {p.roles.map((r) => (
            <div key={r.id} className="pf-role">
              <div className="quiet small">{r.start} to {r.end}</div>
              <div>
                <h3>{r.title}, {r.company}</h3>
                <ul>{r.bullets.slice(0, 3).map((b) => <li key={b.id}>{b.text}</li>)}</ul>
              </div>
            </div>
          ))}
        </section>

        <footer className="pf-foot">Built from the same profile as my CV, so the two always match.</footer>
      </main>
    </div>
  );
}
