import type { Job, WatchedCompany } from "../types.js";
import { getJson } from "../http.js";
import { htmlToText, extractEmails } from "../text.js";

// Public Job Board API: https://developers.greenhouse.io/job-board.html
interface GhJob {
  id: number;
  title: string;
  updated_at: string;
  first_published?: string;
  location?: { name?: string };
  absolute_url: string;
  content?: string;
}

export function parseGreenhouse(c: WatchedCompany, data: { jobs: GhJob[] }): Job[] {
  return data.jobs.map((j) => {
    const description = htmlToText(j.content ?? "");
    const location = j.location?.name ?? "";
    return {
      source: "greenhouse",
      sourceId: String(j.id),
      company: c.name,
      companyDomain: c.domain,
      title: j.title,
      url: j.absolute_url,
      applyUrl: j.absolute_url,
      location,
      remote: /remote|anywhere/i.test(location) ? true : null,
      postedAt: j.first_published ?? null,
      updatedAt: j.updated_at,
      description,
      contactEmails: extractEmails(description),
    };
  });
}

export async function fetchGreenhouse(c: WatchedCompany): Promise<Job[]> {
  const data = await getJson<{ jobs: GhJob[] }>(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(c.handle)}/jobs?content=true`);
  return parseGreenhouse(c, data);
}
