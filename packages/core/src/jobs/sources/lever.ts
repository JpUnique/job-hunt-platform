import type { Job, WatchedCompany } from "../types.js";
import { getJson } from "../http.js";
import { extractEmails } from "../text.js";

// Public postings API: https://github.com/lever/postings-api
interface LeverPosting {
  id: string;
  text: string;
  createdAt?: number;
  updatedAt?: number;
  hostedUrl: string;
  applyUrl?: string;
  categories?: { location?: string; allLocations?: string[]; commitment?: string; team?: string };
  workplaceType?: string;
  descriptionPlain?: string;
  additionalPlain?: string;
  lists?: { text: string; content: string }[];
  salaryRange?: { min?: number; max?: number; currency?: string; interval?: string };
}

const strip = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

export function parseLever(c: WatchedCompany, data: LeverPosting[]): Job[] {
  return data.map((p) => {
    const lists = (p.lists ?? []).map((l) => `${l.text}\n${strip(l.content)}`).join("\n\n");
    const description = [p.descriptionPlain, lists, p.additionalPlain].filter(Boolean).join("\n\n");
    const location = p.categories?.allLocations?.join(", ") || p.categories?.location || "";
    const s = p.salaryRange;
    return {
      source: "lever",
      sourceId: p.id,
      company: c.name,
      companyDomain: c.domain,
      title: p.text,
      url: p.hostedUrl,
      applyUrl: p.applyUrl,
      location,
      remote: p.workplaceType ? p.workplaceType === "remote" : /remote/i.test(location) ? true : null,
      postedAt: p.createdAt ? new Date(p.createdAt).toISOString() : null,
      updatedAt: p.updatedAt ? new Date(p.updatedAt).toISOString() : null,
      description,
      salary: s?.min ? `${s.currency ?? ""} ${s.min}-${s.max ?? ""} ${s.interval ?? ""}`.trim() : undefined,
      contactEmails: extractEmails(description),
    };
  });
}

export async function fetchLever(c: WatchedCompany): Promise<Job[]> {
  const data = await getJson<LeverPosting[]>(`https://api.lever.co/v0/postings/${encodeURIComponent(c.handle)}?mode=json`);
  return parseLever(c, data);
}
