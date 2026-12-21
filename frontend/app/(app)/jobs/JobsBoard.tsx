"use client";
import { useMemo, useState } from "react";
import type { RankedJob } from "@cv-forge/core";
import JobCard from "./JobCard";
import { hoursSince } from "@/components/ui";

type Sort = "rank" | "fresh" | "fit";
const FRESH = { any: Infinity, "24h": 24, "72h": 72, "7d": 168 } as const;

export default function JobsBoard({ ranked }: { ranked: RankedJob[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("rank");
  const [fresh, setFresh] = useState<keyof typeof FRESH>("any");
  const shown = ranked.filter((r) => !r.hidden);
  const hidden = ranked.filter((r) => r.hidden);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const age = (r: RankedJob) => hoursSince(r.job.postedAt ?? r.job.updatedAt) ?? Infinity;
    return shown
      .filter((r) => !needle || `${r.job.title} ${r.job.company} ${r.job.location}`.toLowerCase().includes(needle))
      .filter((r) => age(r) <= FRESH[fresh])
      .sort((a, b) => (sort === "fresh" ? age(a) - age(b) : sort === "fit" ? b.fit.score - a.fit.score : b.rank - a.rank));
  }, [shown, q, sort, fresh]);

  return (
    <section>
      <div className="toolbar">
        <input type="search" placeholder="Search title, company, location" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="seg" role="group" aria-label="Posted within">
          {(Object.keys(FRESH) as (keyof typeof FRESH)[]).map((k) => (
            <button key={k} className={fresh === k ? "on" : ""} onClick={() => setFresh(k)}>{k === "any" ? "Any time" : k}</button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">
          <option value="rank">Best overall</option>
          <option value="fresh">Newest first</option>
          <option value="fit">Best skill fit</option>
        </select>
        <span className="quiet small">{list.length} of {shown.length}</span>
      </div>

      {shown.length === 0 ? (
        <div className="empty"><h3>No jobs yet</h3>Add companies to <code>data/watchlist.json</code>, then run <code>pnpm jobs:scan</code>.</div>
      ) : list.length === 0 ? (
        <div className="empty"><h3>Nothing matches</h3>Try a wider time window or clear the search.</div>
      ) : (
        <div className="stack">{list.map((r) => <JobCard key={r.key} r={r} />)}</div>
      )}

      {hidden.length > 0 && (
        <details className="card mt">
          <summary>{hidden.length} filtered out, with the reason for each</summary>
          <table className="mt"><tbody>{hidden.map((r) => (
            <tr key={r.key}><td><b>{r.job.title}</b><div className="quiet small">{r.job.company || "unknown company"}</div></td><td className="quiet">{r.hiddenReason}</td></tr>
          ))}</tbody></table>
        </details>
      )}
    </section>
  );
}
