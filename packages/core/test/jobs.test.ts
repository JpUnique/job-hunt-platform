import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parseProfile } from "../src/profile/schema.js";
import { parseGreenhouse } from "../src/jobs/sources/greenhouse.js";
import { parseLever } from "../src/jobs/sources/lever.js";
import { parseAshby } from "../src/jobs/sources/ashby.js";
import { parseRemotive } from "../src/jobs/sources/remotive.js";
import { parseHnComment } from "../src/jobs/sources/hn.js";
import { parseJobPostingJsonLd } from "../src/jobs/sources/careersPage.js";
import { fromPastedPost } from "../src/jobs/sources/pasted.js";
import { parseRobots } from "../src/jobs/http.js";
import { htmlToText } from "../src/jobs/text.js";
import { assessTrust } from "../src/jobs/trust.js";
import { eligibilityForLagos } from "../src/jobs/eligibility.js";
import { rankJobs } from "../src/jobs/rank.js";
import type { Job } from "../src/jobs/types.js";

const profile = parseProfile(JSON.parse(readFileSync(new URL("../../../data/profile.json", import.meta.url), "utf8")));
const NOW = new Date("2026-12-07T09:00:00Z");
const LONG =
  "We are hiring a full-stack engineer to build our payments platform with React, Next.js, TypeScript, Node.js and PostgreSQL on AWS. " +
  "You will own features end to end, design REST APIs, work with Stripe webhooks, and improve performance. We hire anywhere in the world. ".repeat(3);

const job = (over: Partial<Job> = {}): Job => ({
  source: "greenhouse", sourceId: "1", company: "Acme", companyDomain: "acme.com", title: "Senior Full-stack Engineer",
  url: "https://boards.greenhouse.io/acme/jobs/1", applyUrl: "https://boards.greenhouse.io/acme/jobs/1", location: "Remote (Worldwide)",
  remote: true, postedAt: "2026-12-03T10:00:00Z", updatedAt: null, description: LONG, contactEmails: [], ...over,
});

describe("sources", () => {
  it("parses Greenhouse with double-encoded HTML", () => {
    const [j] = parseGreenhouse({ name: "Acme", domain: "acme.com", ats: "greenhouse", handle: "acme" }, {
      jobs: [{ id: 7, title: "Software Engineer", updated_at: "2026-12-01T00:00:00Z", location: { name: "Remote - EMEA" }, absolute_url: "https://x/7", content: "&lt;p&gt;Build &amp;amp; ship&lt;/p&gt;" }],
    });
    expect(j!.description).toBe("Build & ship");
    expect(j!.remote).toBe(true);
  });
  it("parses Lever and Ashby", () => {
    const [l] = parseLever({ name: "B", ats: "lever", handle: "b" }, [{ id: "x", text: "Backend Engineer", createdAt: 1764547200000, hostedUrl: "https://jobs.lever.co/b/x", workplaceType: "remote", categories: { location: "Remote" }, descriptionPlain: "Go and Postgres", lists: [{ text: "You have", content: "<li>Go</li>" }] }]);
    expect(l!.postedAt).toBe("2025-12-01T00:00:00.000Z");
    expect(l!.description).toContain("You have");
    const [a] = parseAshby({ name: "C", ats: "ashby", handle: "c" }, { jobs: [{ title: "Engineer", jobUrl: "https://jobs.ashbyhq.com/c/1", isRemote: true, publishedAt: "2026-12-01T00:00:00Z", descriptionPlain: "x" }] });
    expect(a!.remote).toBe(true);
  });
  it("parses Remotive with attribution", () => {
    const [r] = parseRemotive({ jobs: [{ id: 3, url: "https://remotive.com/x", title: "Dev", company_name: "D", publication_date: "2026-12-01T10:00:00", candidate_required_location: "Worldwide", description: "<p>Hi</p>" }] });
    expect(r!.attribution).toMatch(/Remotive/);
    expect(r!.postedAt).toBe("2026-12-01T10:00:00.000Z");
  });
  it("parses an HN Who is hiring comment", () => {
    const j = parseHnComment({ id: 42, author: "founder1", created_at: "2026-12-01T16:00:00Z", text: "Acme | Senior Full-stack Engineer | REMOTE (Worldwide) | $120k-$160k | https://acme.com/careers<p>We use TypeScript. Email jobs [at] acme [dot] com" });
    expect(j).toMatchObject({ company: "Acme", title: "Senior Full-stack Engineer", remote: true, companyDomain: "acme.com", poster: "founder1" });
    expect(j!.contactEmails).toContain("jobs@acme.com");
  });
  it("reads schema.org JobPosting from a careers page", () => {
    const html = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"JobPosting","title":"Full-stack Engineer","datePosted":"2026-11-30","validThrough":"2027-01-30","jobLocationType":"TELECOMMUTE","applicantLocationRequirements":{"@type":"Country","name":"Nigeria"},"hiringOrganization":{"@type":"Organization","name":"Zed","sameAs":"https://zed.io"},"description":"&lt;p&gt;React&lt;/p&gt;"}</script>`;
    const [j] = parseJobPostingJsonLd(html, "https://zed.io/careers/1");
    expect(j).toMatchObject({ company: "Zed", companyDomain: "zed.io", remote: true, location: "Remote (Nigeria)" });
  });
  it("parses robots.txt and HTML", () => {
    expect(parseRobots("User-agent: Googlebot\nDisallow: /a\nUser-agent: *\nDisallow: /private\n")).toEqual(["/private"]);
    expect(htmlToText("<ul><li>One</li><li>Two</li></ul>")).toBe("- One\n- Two");
  });
});

describe("trust filter", () => {
  it("trusts a fresh ATS listing", () => {
    const t = assessTrust(job(), {}, NOW);
    expect(t.verdict).toBe("ok");
    expect(t.responseScore).toBeGreaterThan(60);
  });
  it("hides fee requests", () => {
    const t = assessTrust(job({ description: LONG + " Successful candidates pay a training fee of $50 before starting." }), {}, NOW);
    expect(t.verdict).toBe("hide");
  });
  it("hides chat-app-only recruiter posts with a personal email and no company", () => {
    const p = fromPastedPost({ text: "URGENT HIRING!!! Remote developer, earn $2,000 per week, no experience needed. DM on Telegram to apply. hr.jobs2026@gmail.com" });
    expect(assessTrust(p, {}, NOW).verdict).toBe("hide");
  });
  it("demotes stale and reposted listings", () => {
    const t = assessTrust(job({ postedAt: "2026-09-01T00:00:00Z" }), { timesSeen: 4, firstSeen: "2026-08-01T00:00:00Z" }, NOW);
    expect(t.verdict).toBe("hide");
    expect(t.reasons.join(" ")).toMatch(/Reposted 4 times/);
  });
  it("hides postings past their closing date", () => {
    expect(assessTrust(job({ description: LONG + "\n\nValid through: 2026-11-01" }), {}, NOW).verdict).toBe("hide");
  });
});

describe("eligibility from Lagos", () => {
  it("rejects US-only roles", () => {
    expect(eligibilityForLagos(job({ location: "Remote (US only)", description: "Must be authorized to work in the United States." })).result).toBe("no");
  });
  it("accepts worldwide and EMEA", () => {
    expect(eligibilityForLagos(job()).result).toBe("yes");
    expect(eligibilityForLagos(job({ location: "Remote - EMEA", description: "x" })).result).toBe("yes");
  });
  it("is unclear when remote with no country rule", () => {
    expect(eligibilityForLagos(job({ location: "Remote", description: "React role" })).result).toBe("unclear");
  });
});

describe("ranking", () => {
  it("dedupes across sources, prefers the company's own board, and hides ineligible roles", () => {
    const ranked = rankJobs(profile, [
      job({ source: "remotive", sourceId: "r1", url: "https://remotive.com/1" }),
      job(),
      job({ sourceId: "2", company: "Bigco", title: "Backend Engineer", location: "Remote (US only)" }),
      job({ sourceId: "3", company: "Rusty", title: "Senior Rust Engineer", description: LONG.replace(/React, Next\.js, TypeScript, Node\.js and PostgreSQL/g, "Rust, Kotlin, Scala and Kafka").replace(/REST APIs, work with Stripe webhooks/g, "gRPC and Kafka") }),
    ], () => ({}), NOW);
    expect(ranked).toHaveLength(3);
    expect(ranked[0]!.job.source).toBe("greenhouse");
    expect(ranked[0]!.hidden).toBe(false);
    expect(ranked[0]!.fit.matched).toEqual(expect.arrayContaining(["React", "TypeScript", "PostgreSQL"]));
    expect(ranked.find((r) => r.job.company === "Bigco")!.hidden).toBe(true);
    const rust = ranked.find((r) => r.job.company === "Rusty")!;
    expect(rust.fit.missing).toEqual(expect.arrayContaining(["Rust", "Kafka"]));
    expect(rust.rank).toBeLessThan(ranked[0]!.rank);
  });
});
