import type { Job, WatchedCompany } from "../types.js";
import { getText, robotsAllows } from "../http.js";
import { htmlToText, extractEmails } from "../text.js";

/**
 * Reads schema.org JobPosting data that career pages embed for Google for Jobs.
 * Only fetches pages robots.txt allows. Gives datePosted and validThrough, which
 * the ghost-job check uses.
 */
export function parseJobPostingJsonLd(html: string, pageUrl: string, c?: WatchedCompany): Job[] {
  const blocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]!);
  const out: Job[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    const n = node as Record<string, any>;
    if (n["@graph"]) visit(n["@graph"]);
    const type = n["@type"];
    if (type === "JobPosting" || (Array.isArray(type) && type.includes("JobPosting"))) {
      const org = n.hiringOrganization ?? {};
      const loc = [n.jobLocation].flat().filter(Boolean).map((l: any) => l?.address?.addressLocality ?? l?.address?.addressCountry ?? "").filter(Boolean).join(", ");
      const description = htmlToText(String(n.description ?? ""));
      const orgUrl: string | undefined = org.sameAs ?? org.url;
      out.push({
        source: "careers-page",
        sourceId: String(n.identifier?.value ?? n.url ?? pageUrl),
        company: org.name ?? c?.name ?? "",
        companyDomain: c?.domain ?? (orgUrl ? new URL(orgUrl).hostname.replace(/^www\./, "") : undefined),
        title: String(n.title ?? ""),
        url: n.url ?? pageUrl,
        applyUrl: n.directApply ? (n.url ?? pageUrl) : undefined,
        location: n.jobLocationType === "TELECOMMUTE" ? `Remote${n.applicantLocationRequirements ? ` (${[n.applicantLocationRequirements].flat().map((a: any) => a?.name).filter(Boolean).join(", ")})` : ""}` : loc,
        remote: n.jobLocationType === "TELECOMMUTE" ? true : null,
        postedAt: n.datePosted ?? null,
        updatedAt: null,
        description: n.validThrough ? `${description}\n\nValid through: ${n.validThrough}` : description,
        contactEmails: extractEmails(description),
      });
    }
  };
  for (const b of blocks) {
    try {
      visit(JSON.parse(b));
    } catch {
      /* malformed block: skip */
    }
  }
  return out;
}

export async function fetchCareersPage(c: WatchedCompany): Promise<Job[]> {
  if (!(await robotsAllows(c.handle))) return [];
  return parseJobPostingJsonLd(await getText(c.handle), c.handle, c);
}
