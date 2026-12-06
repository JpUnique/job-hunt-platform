/**
 * Usage: pnpm jobs:scan [--watchlist ../../data/watchlist.json] [--out out]
 * Pulls all sources, filters spam and ghost jobs, ranks by fit, writes out/shortlist.md and out/shortlist.json.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseProfile } from "../profile/schema.js";
import { ingestAll } from "../jobs/ingest.js";
import { rankJobs, jobKey } from "../jobs/rank.js";
import { JobStore } from "../jobs/store.js";
import type { WatchedCompany } from "../jobs/types.js";
import { Tracker } from "../tracker/tracker.js";

const args = process.argv.slice(2);
const flag = (n: string, d: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 && args[i + 1] ? args[i + 1]! : d;
};
const profile = parseProfile(JSON.parse(readFileSync(flag("profile", "../../data/profile.json"), "utf8")));
const watchlist = JSON.parse(readFileSync(flag("watchlist", "../../data/watchlist.json"), "utf8")) as WatchedCompany[];
const out = flag("out", "out");
const store = new JobStore(flag("store", "../../data/job-history.json"));

// Past reply rates from the tracker make companies and sources that answer rank higher.
store.data.replyRates = new Tracker(flag("tracker", "../../data/applications.json")).replyRates();
const { jobs, errors } = await ingestAll(watchlist);
const ranked = rankJobs(profile, jobs, (key, job) => store.history(key, job.company, job.source));
store.recordScan(new Map(jobs.map((j) => [jobKey(j), `${j.source}:${j.sourceId}`])));
store.save();

mkdirSync(out, { recursive: true });
writeFileSync(join(out, "shortlist.json"), JSON.stringify(ranked, null, 2));
const shown = ranked.filter((r) => !r.hidden);
const hidden = ranked.filter((r) => r.hidden);
const line = (r: (typeof ranked)[number]) =>
  [
    `### ${r.job.title} at ${r.job.company} (rank ${r.rank})`,
    `${r.job.location || "Location not stated"} · posted ${r.job.postedAt?.slice(0, 10) ?? "date unknown"} · [open posting](${r.job.url})${r.job.attribution ? ` · ${r.job.attribution}` : ""}`,
    `- Fit ${r.fit.score}: has ${r.fit.matched.join(", ") || "none"}${r.fit.missing.length ? `; missing ${r.fit.missing.join(", ")}` : ""}`,
    `- Trust ${r.trust.score} (${r.trust.verdict})${r.trust.reasons.length ? `: ${r.trust.reasons.join(" ")}` : ""}`,
    `- Reply chance ${r.trust.responseScore}: ${r.trust.responseReasons.join(" ") || "no strong signals"}`,
    `- Location: ${r.eligibility.reason}`,
    "",
  ].join("\n");
writeFileSync(
  join(out, "shortlist.md"),
  [
    `# Shortlist, ${new Date().toISOString().slice(0, 10)}`,
    `${jobs.length} postings pulled, ${ranked.length} after removing duplicates, ${shown.length} shown, ${hidden.length} hidden.`,
    "",
    ...shown.slice(0, 40).map(line),
    "## Hidden",
    ...hidden.map((r) => `- ${r.job.title} at ${r.job.company}: ${r.hiddenReason}`),
    ...(errors.length ? ["", "## Sources that failed", ...errors.map((e) => `- ${e.source}: ${e.message}`)] : []),
  ].join("\n"),
);
console.log(`${shown.length} jobs shortlisted, ${hidden.length} hidden. See ${out}/shortlist.md`);
