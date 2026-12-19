import { loadShortlist } from "@/lib/data";
import type { RankedJob } from "@cv-forge/core";
import PastePost from "./PastePost";
import JobCard from "./JobCard";

export const dynamic = "force-dynamic";

export default function JobsPage() {
  const ranked = loadShortlist<RankedJob>();
  const shown = ranked.filter((r) => !r.hidden);
  const hidden = ranked.filter((r) => r.hidden);
  return (
    <>
      <h1>Jobs</h1>
      <p className="quiet">From company hiring boards, Remotive, HN Who is hiring and careers pages. Run <code>pnpm jobs:scan</code> to refresh.</p>
      <PastePost />
      <h2>Shortlist ({shown.length})</h2>
      {shown.length === 0 && <p>No scan yet.</p>}
      {shown.map((r) => <JobCard key={r.key} r={r} />)}
      {hidden.length > 0 && (
        <details>
          <summary>{hidden.length} hidden</summary>
          <table><tbody>{hidden.map((r) => (
            <tr key={r.key}><td>{r.job.title} at {r.job.company}</td><td className="quiet">{r.hiddenReason}</td></tr>
          ))}</tbody></table>
        </details>
      )}
    </>
  );
}

