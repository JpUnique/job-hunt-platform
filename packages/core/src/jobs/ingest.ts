import type { Job, WatchedCompany } from "./types.js";
import { fetchGreenhouse } from "./sources/greenhouse.js";
import { fetchLever } from "./sources/lever.js";
import { fetchAshby } from "./sources/ashby.js";
import { fetchCareersPage } from "./sources/careersPage.js";
import { fetchRemotive } from "./sources/remotive.js";
import { fetchHnWhoIsHiring } from "./sources/hn.js";

export interface IngestReport {
  jobs: Job[];
  errors: { source: string; message: string }[];
}

const RELEVANT = /engineer|developer|full[- ]?stack|backend|back-end|frontend|front-end|software|platform|web/i;

/** Pulls every source once. Run at most once or twice a day (Remotive allows 4 calls a day). */
export async function ingestAll(watchlist: WatchedCompany[], opts: { remotive?: boolean; hn?: boolean } = {}): Promise<IngestReport> {
  const jobs: Job[] = [];
  const errors: IngestReport["errors"] = [];
  const run = async (label: string, f: () => Promise<Job[]>) => {
    try {
      jobs.push(...(await f()));
    } catch (e) {
      errors.push({ source: label, message: (e as Error).message });
    }
  };
  for (const c of watchlist) {
    const f = { greenhouse: fetchGreenhouse, lever: fetchLever, ashby: fetchAshby, "careers-page": fetchCareersPage, workable: null }[c.ats];
    if (!f) {
      errors.push({ source: `${c.name} (${c.ats})`, message: "Source not supported yet." });
      continue;
    }
    await run(`${c.name} (${c.ats})`, () => f(c));
  }
  if (opts.remotive !== false) await run("Remotive", () => fetchRemotive());
  if (opts.hn !== false) await run("HN Who is hiring", fetchHnWhoIsHiring);
  return { jobs: jobs.filter((j) => RELEVANT.test(j.title)), errors };
}
