import type { Job } from "../types.js";
import { getJson } from "../http.js";
import { htmlToText, extractEmails } from "../text.js";

// Hacker News "Ask HN: Who is hiring?" via the public Algolia HN API (https://hn.algolia.com/api).
interface HnItem {
  id: number;
  author?: string;
  created_at: string;
  text?: string | null;
  title?: string;
  children?: HnItem[];
}

/** HN posts usually start "Company | Role | Location | REMOTE | salary | url". */
export function parseHnComment(c: HnItem): Job | null {
  if (!c.text || !c.author) return null;
  const text = htmlToText(c.text);
  const first = text.split("\n")[0] ?? "";
  const parts = first.split("|").map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const urlMatch = text.match(/https?:\/\/[^\s)]+/);
  const domain = urlMatch ? new URL(urlMatch[0]).hostname.replace(/^www\./, "") : undefined;
  const remote = /\bremote\b/i.test(first) ? true : /\bonsite\b|\bon-site\b/i.test(first) ? false : null;
  return {
    source: "hn",
    sourceId: String(c.id),
    company: parts[0]!,
    companyDomain: domain,
    title: parts.slice(1).find((p) => /engineer|developer|stack|backend|frontend|software|cto|lead/i.test(p)) ?? parts[1]!,
    url: `https://news.ycombinator.com/item?id=${c.id}`,
    location: parts.find((p) => /remote|onsite|hybrid|[A-Z][a-z]+, ?[A-Z]{2}|europe|emea|us|uk|africa|worldwide/i.test(p)) ?? "",
    remote,
    postedAt: c.created_at,
    updatedAt: null,
    description: text,
    contactEmails: extractEmails(text.replace(/\s*\[?\(?\s*at\s*\)?\]?\s*/gi, "@").replace(/\s*\[?\(?\s*dot\s*\)?\]?\s*/gi, ".")),
    poster: c.author,
  };
}

export async function fetchHnWhoIsHiring(): Promise<Job[]> {
  const search = await getJson<{ hits: { objectID: string; title: string }[] }>(
    "https://hn.algolia.com/api/v1/search_by_date?tags=story,author_whoishiring&hitsPerPage=5",
  );
  const thread = search.hits.find((h) => /who is hiring/i.test(h.title));
  if (!thread) return [];
  const item = await getJson<HnItem>(`https://hn.algolia.com/api/v1/items/${thread.objectID}`);
  return (item.children ?? []).map(parseHnComment).filter((j): j is Job => j !== null);
}
