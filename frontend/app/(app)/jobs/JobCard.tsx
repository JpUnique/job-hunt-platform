import Link from "next/link";
import type { RankedJob } from "@cv-forge/core";
import { Meter, Ring, ago, hoursSince } from "@/components/ui";
import { ExternalIcon, FileIcon, ShieldIcon } from "@/components/icons";

export default function JobCard({ r }: { r: RankedJob }) {
  const posted = r.job.postedAt ?? r.job.updatedAt;
  const h = hoursSince(posted);
  const trustTone = r.trust.verdict === "ok" ? "good" : r.trust.verdict === "warn" ? "warn" : "bad";
  return (
    <article className="card job">
      <Ring value={r.rank} title="Overall rank" />
      <div style={{ minWidth: 0 }}>
        <div className="row">
          <span className="job-title">{r.job.title}</span>
          {h !== null && h <= 24 && <span className="badge brand">new</span>}
          {r.job.remote && <span className="badge">remote</span>}
        </div>
        <div className="job-meta">
          {r.job.company || "unknown company"} · {r.job.location || "location not stated"} · {ago(posted) ?? "date unknown"}
          {r.job.salary && <> · {r.job.salary}</>}
        </div>
        <div className="job-reasons">
          {r.fit.matched.map((s) => <span key={s} className="chip">{s}</span>)}
          {r.fit.missing.map((s) => <span key={s} className="chip miss" title="Not in your profile">{s}</span>)}
        </div>
        {r.trust.reasons.length > 0 && (
          <div className={`small mt row`} style={{ gap: 6 }}>
            <span className={`badge ${trustTone}`}><ShieldIcon width={12} height={12} />trust</span>
            <span className="quiet">{r.trust.reasons.join(" ")}</span>
          </div>
        )}
        <div className="quiet small" style={{ marginTop: 6 }}>{r.eligibility.reason}</div>
        <div className="job-actions">
          <Link href={`/tailor?job=${encodeURIComponent(r.key)}`} className="btn sm"><FileIcon />Tailor CV</Link>
          {r.job.url && <a href={r.job.url} target="_blank" rel="noreferrer" className="btn ghost sm"><ExternalIcon />Open posting</a>}
        </div>
        {r.job.attribution && <div className="quiet small" style={{ marginTop: 8 }}>{r.job.attribution}</div>}
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <Meter label="Skill fit" value={r.fit.score} />
        <Meter label="Trust" value={r.trust.score} />
        <Meter label="Reply" value={r.trust.responseScore} />
      </div>
    </article>
  );
}
