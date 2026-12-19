import { loadProfile } from "@/lib/data";
export const dynamic = "force-dynamic";

export const metadata = { title: "Johnpaul Nwaekwu, full-stack engineer" };

/** Public portfolio, generated from the same profile as the CV so the two never disagree. */
export default function Portfolio() {
  const p = loadProfile();
  return (
    <>
      <h1>{p.name}</h1>
      <p>{p.summary.text}</p>
      <p className="quiet">{p.location} · <a href={`mailto:${p.email}`}>{p.email}</a> · {p.links.map((l, i) => <span key={l.url}>{i > 0 && " · "}<a href={l.url}>{l.label.replace(/^https?:\/\/(www\.)?/, "")}</a></span>)}</p>

      <h2>Projects</h2>
      {p.projects.map((x) => (
        <section key={x.id} className="card">
          <h3 style={{ margin: "0 0 4px" }}>{x.name}</h3>
          <p className="quiet" style={{ marginTop: 0 }}>{x.tagline}</p>
          {x.media.map((m) => m.kind === "image"
            ? <img key={m.src} src={m.src} alt={m.alt} style={{ maxWidth: "100%", borderRadius: 8, border: "1px solid var(--line)" }} />
            : <video key={m.src} src={m.src} controls style={{ maxWidth: "100%", borderRadius: 8 }} />)}
          {x.problem && <p>{x.problem}</p>}
          {x.built.length > 0 && <><b>What I built</b><ul>{x.built.map((b) => <li key={b}>{b}</li>)}</ul></>}
          {x.outcomes.length > 0 && <><b>Results</b><ul>{x.outcomes.map((o) => <li key={o}>{o}</li>)}</ul></>}
          <div>{x.stack.map((s) => <span key={s} className="pill">{s}</span>)}</div>
          {x.links.length > 0 && <p>{x.links.map((l) => <a key={l.url} href={l.url} style={{ marginRight: 12 }}>{l.label}</a>)}</p>}
        </section>
      ))}

      <h2>Experience</h2>
      {p.roles.map((r) => (
        <div key={r.id} className="card">
          <div className="row" style={{ justifyContent: "space-between" }}><b>{r.title}, {r.company}</b><span className="quiet">{r.start} to {r.end}</span></div>
          <ul>{r.bullets.slice(0, 3).map((b) => <li key={b.id}>{b.text}</li>)}</ul>
        </div>
      ))}
    </>
  );
}
