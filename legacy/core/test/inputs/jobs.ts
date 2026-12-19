import type { Job } from "../../src/jobs/types";
import type { Case } from "../fixtureRunner";

const NOW = "2026-12-07T09:00:00Z";
const LONG =
  "We are hiring a full-stack engineer to build our payments platform with React, Next.js, TypeScript, Node.js and PostgreSQL on AWS. " +
  "You will own features end to end, design REST APIs, work with Stripe webhooks, and improve performance. We hire anywhere in the world. ".repeat(3);

const job = (over: Partial<Job> = {}): Job => ({
  source: "greenhouse", sourceId: "1", company: "Acme", companyDomain: "acme.com", title: "Senior Full-stack Engineer",
  url: "https://boards.greenhouse.io/acme/jobs/1", applyUrl: "https://boards.greenhouse.io/acme/jobs/1", location: "Remote (Worldwide)",
  remote: true, postedAt: "2026-12-03T10:00:00Z", updatedAt: null, description: LONG, contactEmails: [], ...over,
});
const trust = (name: string, j: Job, history = {}): Case => ({ name, fn: "trust.assess", input: { job: j, history, now: NOW } });
const eligible = (name: string, j: Job): Case => ({ name, fn: "eligibility.lagos", input: { job: j } });

export const jobCases: Case[] = [
  { name: "Greenhouse double-encoded HTML", fn: "sources.greenhouse", input: { company: { name: "Acme", domain: "acme.com", ats: "greenhouse", handle: "acme" }, data: { jobs: [{ id: 7, title: "Software Engineer", updated_at: "2026-12-01T00:00:00Z", location: { name: "Remote - EMEA" }, absolute_url: "https://x/7", content: "&lt;p&gt;Build &amp;amp; ship&lt;/p&gt;" }] } } },
  { name: "Lever posting", fn: "sources.lever", input: { company: { name: "B", ats: "lever", handle: "b" }, data: [{ id: "x", text: "Backend Engineer", createdAt: 1764547200000, hostedUrl: "https://jobs.lever.co/b/x", workplaceType: "remote", categories: { location: "Remote" }, descriptionPlain: "Go and Postgres", lists: [{ text: "You have", content: "<li>Go</li>" }] }] } },
  { name: "Ashby posting", fn: "sources.ashby", input: { company: { name: "C", ats: "ashby", handle: "c" }, data: { jobs: [{ title: "Engineer", jobUrl: "https://jobs.ashbyhq.com/c/1", isRemote: true, publishedAt: "2026-12-01T00:00:00Z", descriptionPlain: "x" }] } } },
  { name: "Remotive with attribution", fn: "sources.remotive", input: { data: { jobs: [{ id: 3, url: "https://remotive.com/x", title: "Dev", company_name: "D", publication_date: "2026-12-01T10:00:00", candidate_required_location: "Worldwide", description: "<p>Hi</p>" }] } } },
  { name: "HN Who is hiring comment", fn: "sources.hn", input: { item: { id: 42, author: "founder1", created_at: "2026-12-01T16:00:00Z", text: "Acme | Senior Full-stack Engineer | REMOTE (Worldwide) | $120k-$160k | https://acme.com/careers<p>We use TypeScript. Email jobs [at] acme [dot] com" } } },
  { name: "schema.org JobPosting", fn: "sources.jsonld", input: { url: "https://zed.io/careers/1", html: `<script type="application/ld+json">{"@context":"https://schema.org","@type":"JobPosting","title":"Full-stack Engineer","datePosted":"2026-11-30","validThrough":"2027-01-30","jobLocationType":"TELECOMMUTE","applicantLocationRequirements":{"@type":"Country","name":"Nigeria"},"hiringOrganization":{"@type":"Organization","name":"Zed","sameAs":"https://zed.io"},"description":"&lt;p&gt;React&lt;/p&gt;"}</script>` } },
  { name: "robots.txt rules for any agent", fn: "http.parseRobots", input: { text: "User-agent: Googlebot\nDisallow: /a\nUser-agent: *\nDisallow: /private\n" } },
  { name: "HTML list to text", fn: "text.htmlToText", input: { html: "<ul><li>One</li><li>Two</li></ul>" } },
  { name: "pasted recruiter post", fn: "sources.pasted", input: { text: "URGENT HIRING!!! Remote developer, earn $2,000 per week, no experience needed. DM on Telegram to apply. hr.jobs2026@gmail.com" } },
  trust("fresh ATS listing is trusted", job()),
  trust("fee request is hidden", job({ description: LONG + " Successful candidates pay a training fee of $50 before starting." })),
  trust("chat-app-only post is hidden", job({ source: "pasted", company: "", companyDomain: undefined, postedAt: null, description: "URGENT HIRING!!! Remote developer, earn $2,000 per week, no experience needed. DM on Telegram to apply. hr.jobs2026@gmail.com", contactEmails: ["hr.jobs2026@gmail.com"] })),
  trust("stale and reposted listing is hidden", job({ postedAt: "2026-09-01T00:00:00Z" }), { timesSeen: 4, firstSeen: "2026-08-01T00:00:00Z" }),
  trust("closed posting is hidden", job({ description: LONG + "\n\nValid through: 2026-11-01" })),
  eligible("US-only is rejected", job({ location: "Remote (US only)", description: "Must be authorized to work in the United States." })),
  eligible("worldwide is accepted", job()),
  eligible("EMEA is accepted", job({ location: "Remote - EMEA", description: "x" })),
  eligible("remote with no country rule is unclear", job({ location: "Remote", description: "React role" })),
  { name: "dedupes, prefers the company board, hides ineligible", fn: "rank.jobs", input: { now: NOW, jobs: [
    job({ source: "remotive", sourceId: "r1", url: "https://remotive.com/1" }),
    job(),
    job({ sourceId: "2", company: "Bigco", title: "Backend Engineer", location: "Remote (US only)" }),
    job({ sourceId: "3", company: "Rusty", title: "Senior Rust Engineer", description: LONG.replace(/React, Next\.js, TypeScript, Node\.js and PostgreSQL/g, "Rust, Kotlin, Scala and Kafka").replace(/REST APIs, work with Stripe webhooks/g, "gRPC and Kafka") }),
  ] } },
];
