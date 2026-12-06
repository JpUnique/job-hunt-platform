import type { RankedJob } from "@cv-forge/core";

export default function JobCard({ r }: { r: RankedJob }) {
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <b>{r.job.title} at {r.job.company || "unknown company"}</b>
        <span className="pill">rank {r.rank}</span>
      </div>
      <div className="quiet">
        {r.job.location || "Location not stated"} · posted {r.job.postedAt?.slice(0, 10) ?? "date unknown"}
        {r.job.url && <> · <a href={r.job.url} target="_blank" rel="noreferrer">open posting</a></>}
        {r.job.attribution && <> · {r.job.attribution}</>}
      </div>
      <div>Fit {r.fit.score}: has {r.fit.matched.join(", ") || "none"}{r.fit.missing.length > 0 && <span className="warning">; missing {r.fit.missing.join(", ")}</span>}</div>
      <div className={r.trust.verdict === "ok" ? "ok" : r.trust.verdict === "warn" ? "warning" : "violation"}>
        Trust {r.trust.score}{r.trust.reasons.length > 0 && `: ${r.trust.reasons.join(" ")}`}
      </div>
      <div>Reply chance {r.trust.responseScore}{r.trust.responseReasons.length > 0 && `: ${r.trust.responseReasons.join(" ")}`}</div>
      <div className="quiet">{r.eligibility.reason}</div>
    </div>
  );
}
