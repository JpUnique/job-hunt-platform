import type { Job, WatchedCompany } from "../types.js";
import { getJson } from "../http.js";
import { extractEmails } from "../text.js";

// Public Job Posting API: https://developers.ashbyhq.com/docs/public-job-posting-api
interface AshbyJob {
  id?: string;
  title: string;
  location?: string;
  isRemote?: boolean;
  workplaceType?: "OnSite" | "Remote" | "Hybrid";
  publishedAt?: string;
  jobUrl: string;
  applyUrl?: string;
  descriptionPlain?: string;
  employmentType?: string;
  compensation?: { compensationTierSummary?: string; scrapeableCompensationSalarySummary?: string };
}

export function parseAshby(c: WatchedCompany, data: { jobs: AshbyJob[] }): Job[] {
  return data.jobs.map((j) => ({
    source: "ashby",
    sourceId: j.id ?? j.jobUrl,
    company: c.name,
    companyDomain: c.domain,
    title: j.title,
    url: j.jobUrl,
    applyUrl: j.applyUrl,
    location: j.location ?? "",
    remote: j.isRemote ?? (j.workplaceType ? j.workplaceType === "Remote" : null),
    postedAt: j.publishedAt ?? null,
    updatedAt: null,
    description: j.descriptionPlain ?? "",
    salary: j.compensation?.compensationTierSummary ?? j.compensation?.scrapeableCompensationSalarySummary,
    contactEmails: extractEmails(j.descriptionPlain ?? ""),
  }));
}

export async function fetchAshby(c: WatchedCompany): Promise<Job[]> {
  const data = await getJson<{ jobs: AshbyJob[] }>(
    `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(c.handle)}?includeCompensation=true`,
  );
  return parseAshby(c, data);
}
