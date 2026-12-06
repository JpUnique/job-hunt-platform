import type { Profile } from "../profile/schema.js";
import type { Job } from "./types.js";
import { assessTrust, type History, type TrustResult } from "./trust.js";
import { eligibilityForLagos, type Eligibility } from "./eligibility.js";
import { scoreFit, type FitResult } from "./fit.js";

export interface RankedJob {
  job: Job;
  key: string;
  trust: TrustResult;
  eligibility: { result: Eligibility; reason: string };
  fit: FitResult;
  rank: number; // overall, 0-100
  hidden: boolean;
  hiddenReason?: string;
}

/** Same role seen on several sources (or reposted) collapses to one key. */
export function jobKey(j: Job): string {
  const n = (s: string) => s.toLowerCase().replace(/\(.*?\)|senior|sr\.?|remote|[^a-z0-9]/g, "");
  return `${n(j.company)}::${n(j.title)}`;
}

export function rankJobs(profile: Profile, jobs: Job[], history: (key: string, job: Job) => History = () => ({}), now = new Date()): RankedJob[] {
  // Prefer the company's own listing when the same role appears on several sources.
  const pref: Record<string, number> = { greenhouse: 0, lever: 0, ashby: 0, workable: 0, "careers-page": 1, hn: 2, remotive: 3, pasted: 4 };
  const best = new Map<string, Job>();
  for (const j of jobs) {
    const k = jobKey(j);
    const cur = best.get(k);
    if (!cur || (pref[j.source] ?? 9) < (pref[cur.source] ?? 9)) best.set(k, j);
  }
  return [...best.entries()]
    .map(([key, job]) => {
      const trust = assessTrust(job, history(key, job), now);
      const eligibility = eligibilityForLagos(job);
      const fit = scoreFit(profile, job);
      const hiddenReason =
        trust.verdict === "hide" ? trust.reasons[0] : eligibility.result === "no" ? eligibility.reason : fit.score < 35 ? "Low skill match." : undefined;
      const rank = Math.round(0.45 * fit.score + 0.3 * trust.responseScore + 0.25 * trust.score - (eligibility.result === "unclear" ? 8 : 0));
      return { job, key, trust, eligibility, fit, rank, hidden: !!hiddenReason, hiddenReason };
    })
    .sort((a, b) => Number(a.hidden) - Number(b.hidden) || b.rank - a.rank);
}
