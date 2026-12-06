import type { Job } from "../types.js";
import { extractEmails } from "../text.js";

/** A recruiter or HR post JP pasted in (from X, LinkedIn, WhatsApp, email). */
export function fromPastedPost(input: { text: string; url?: string; company?: string; title?: string; poster?: string; postedAt?: string }): Job {
  const firstLine = input.text.trim().split("\n")[0] ?? "";
  return {
    source: "pasted",
    sourceId: input.url ?? `pasted-${hash(input.text)}`,
    company: input.company ?? "",
    title: input.title ?? firstLine.slice(0, 120),
    url: input.url ?? "",
    location: /remote/i.test(input.text) ? "Remote" : "",
    remote: /\bremote\b/i.test(input.text) ? true : null,
    postedAt: input.postedAt ?? null,
    updatedAt: null,
    description: input.text,
    contactEmails: extractEmails(input.text),
    poster: input.poster,
  };
}

function hash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
