import type { Job } from "../types.js";
import { getJson } from "../http.js";
import { htmlToText, extractEmails } from "../text.js";

// https://remotive.com/remote-jobs/api — at most 4 calls a day; credit Remotive and link back; jobs are 24h delayed.
interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  job_type?: string;
  publication_date: string;
  candidate_required_location?: string;
  salary?: string;
  description: string;
}

export function parseRemotive(data: { jobs: RemotiveJob[] }): Job[] {
  return data.jobs.map((j) => {
    const description = htmlToText(j.description);
    return {
      source: "remotive",
      sourceId: String(j.id),
      company: j.company_name,
      title: j.title,
      url: j.url,
      location: j.candidate_required_location || "Worldwide",
      remote: true,
      postedAt: j.publication_date ? new Date(j.publication_date + (/[zZ]|[+-]\d\d:?\d\d$/.test(j.publication_date) ? "" : "Z")).toISOString() : null,
      updatedAt: null,
      description,
      salary: j.salary || undefined,
      contactEmails: extractEmails(description),
      attribution: "Source: Remotive (remotive.com)",
    };
  });
}

export async function fetchRemotive(search?: string): Promise<Job[]> {
  const q = new URLSearchParams({ category: "software-dev" });
  if (search) q.set("search", search);
  return parseRemotive(await getJson(`https://remotive.com/api/remote-jobs?${q}`));
}
