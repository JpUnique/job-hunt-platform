import Link from "next/link";
import type { RankedJob } from "@cv-forge/core";
import { loadProfile, loadShortlist, loadTracker } from "@/lib/data";
import { PageHeader, Ring, ago, hoursSince } from "@/components/ui";
import { AlertIcon, ArrowIcon, ClockIcon, FileIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default function Today() {
  const p = loadProfile();
  const ranked = loadShortlist<RankedJob>();
  const shown = ranked.filter((r) => !r.hidden);
  const hidden = ranked.length - shown.length;
  const fresh = shown.filter((r) => (hoursSince(r.job.postedAt ?? r.job.updatedAt) ?? Infinity) <= 72);
  const tracker = loadTracker();
  const apps = tracker.apps;
  const due = tracker.due();
  const sent = apps.filter((a) => a.appliedAt).length;
  const replied = apps.filter((a) => ["replied", "interview", "offer"].includes(a.status)).length;
  const interviews = apps.filter((a) => a.status === "interview" || a.status === "offer").length;
  const replyRate = sent ? Math.round((replied / sent) * 100) : null;
  const unconfirmed = [...new Set([
    ...p.summary.claims.filter((c) => c.status === "unconfirmed").map((c) => c.text),
    ...p.skills.flatMap((g) => g.items.filter((i) => i.status === "unconfirmed").map((i) => i.name)),
  ])];
  const top = shown.slice(0, 5);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <PageHeader
        title={`${greet}, ${p.name.split(" ")[0]}`}
        subtitle="Fresh roles first, a tailored CV for each, and a follow-up for every application."
        actions={<Link href="/tailor" className="btn"><FileIcon />Tailor a CV</Link>}
      />
      <div className="page stack">
        <div className="grid grid-4">
          <div className="card stat"><span className="stat-label">Worth applying to</span><span className="stat-value">{shown.length}</span><span className="stat-note">{fresh.length} posted in the last 72 hours</span></div>
          <div className="card stat"><span className="stat-label">Filtered out</span><span className="stat-value">{hidden}</span><span className="stat-note">spam, ghost, ineligible or poor fit</span></div>
          <div className="card stat"><span className="stat-label">Applications sent</span><span className="stat-value">{sent}</span><span className="stat-note">{replyRate === null ? "no replies tracked yet" : `${replyRate}% reply rate`}</span></div>
          <div className="card stat"><span className="stat-label">Interviews</span><span className="stat-value">{interviews}</span><span className="stat-note">{replied} replies so far</span></div>
        </div>

        {unconfirmed.length > 0 && (
          <div className="callout warn"><AlertIcon /><div><b>Confirm these in your profile.</b> They are flagged every time they appear in a CV: {unconfirmed.join(", ")}.</div></div>
        )}

        <div className="split">
          <section className="card">
            <div className="card-head">
              <h2>Best matches right now</h2>
              <Link href="/jobs" className="row small">All jobs <ArrowIcon width={14} height={14} /></Link>
            </div>
            {top.length === 0 ? (
              <div className="empty"><h3>No scan yet</h3>Run <code>pnpm jobs:scan</code> to pull fresh roles from your watchlist.</div>
            ) : (
              <div className="list">
                {top.map((r) => (
                  <div key={r.key} className="list-item">
                    <Ring value={r.rank} title="Overall rank" />
                    <div className="grow">
                      <div className="truncate"><b>{r.job.title}</b> at {r.job.company || "unknown company"}</div>
                      <div className="quiet small truncate">{r.job.location || "Location not stated"}{ago(r.job.postedAt ?? r.job.updatedAt) && ` · ${ago(r.job.postedAt ?? r.job.updatedAt)}`}</div>
                    </div>
                    <Link className="btn ghost sm" href={`/tailor?job=${encodeURIComponent(r.key)}`}>Tailor</Link>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-head"><h2>Follow up today</h2><ClockIcon width={16} height={16} className="quiet" /></div>
            {due.followUp.length === 0 && due.markNoReply.length === 0 ? (
              <p className="quiet small">Nothing due. Follow-ups appear 7 and 14 days after you apply.</p>
            ) : (
              <div className="list">
                {due.followUp.map((a) => (
                  <div key={a.id} className="list-item"><div className="grow truncate"><b>{a.company}</b><div className="quiet small">{a.title}</div></div><span className="badge warn">follow up</span></div>
                ))}
                {due.markNoReply.map((a) => (
                  <div key={a.id} className="list-item"><div className="grow truncate"><b>{a.company}</b><div className="quiet small">{a.title}</div></div><span className="badge">3 weeks, no reply</span></div>
                ))}
              </div>
            )}
            <Link href="/tracker" className="btn ghost sm mt">Open applications</Link>
          </section>
        </div>
      </div>
    </>
  );
}
