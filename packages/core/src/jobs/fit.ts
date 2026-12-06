import type { Profile } from "../profile/schema.js";
import type { Job } from "./types.js";
import { mentions } from "../truth/check.js";

/** Common terms in engineering postings, used to spot what a posting asks for. */
const VOCAB = [
  "React", "Next.js", "TypeScript", "JavaScript", "Node.js", "NestJS", "Express", "Go", "Golang", "Python", "Django", "FastAPI", "Flask",
  "Java", "Kotlin", "Spring", "Rust", "Ruby", "Rails", "PHP", "Laravel", "C#", ".NET", "Elixir", "Scala", "Vue", "Angular", "Svelte",
  "React Native", "Flutter", "Swift", "GraphQL", "REST", "gRPC", "tRPC", "WebSockets", "PostgreSQL", "Postgres", "MySQL", "MongoDB",
  "Redis", "Elasticsearch", "Kafka", "RabbitMQ", "SQS", "DynamoDB", "Snowflake", "BigQuery", "AWS", "GCP", "Azure", "Cloudflare",
  "Docker", "Kubernetes", "Terraform", "Helm", "CI/CD", "GitHub Actions", "Jest", "Playwright", "Cypress", "Tailwind", "microservices",
  "serverless", "Lambda", "Stripe", "Paystack", "payments", "fintech", "LLM", "AI", "machine learning", "OpenAI", "Prometheus",
  "Grafana", "Sentry", "Datadog", "observability", "Supabase", "Prisma", "Drizzle", "Vercel",
];
const ALIASES: Record<string, string> = { Golang: "Go", Postgres: "PostgreSQL", Express: "Express.js" };

export interface FitResult {
  score: number; // 0-100
  matched: string[];
  missing: string[];
  seniority: "below" | "match" | "stretch";
}

function profileText(p: Profile): string {
  return [
    ...p.skills.flatMap((g) => g.items.map((i) => i.name)),
    ...p.roles.flatMap((r) => r.bullets.flatMap((b) => [b.text, ...b.skills])),
    p.summary.text,
  ].join("\n");
}

/**
 * Cheap, deterministic fit score that runs on every posting. The AI is only
 * called when JP chooses to tailor for a posting.
 */
export function scoreFit(profile: Profile, job: Job): FitResult {
  const corpus = profileText(profile);
  const text = `${job.title}\n${job.description}`;
  const asked = [...new Set(VOCAB.filter((t) => mentions(text, t)).map((t) => ALIASES[t] ?? t))];
  const matched = asked.filter((t) => mentions(corpus, t));
  const missing = asked.filter((t) => !matched.includes(t));
  const title = job.title.toLowerCase();
  const seniority = /\b(intern|junior|graduate|entry)\b/.test(title) ? "below" : /\b(staff|principal|director|head of|vp|architect)\b/.test(title) ? "stretch" : "match";
  const roleFit = /full[- ]?stack|backend|back-end|frontend|front-end|software engineer|web developer|platform engineer|product engineer/i.test(job.title) ? 1 : 0.4;
  const skillFit = asked.length ? matched.length / asked.length : 0.3;
  const score = Math.round(100 * (0.7 * skillFit + 0.3 * roleFit) * (seniority === "match" ? 1 : 0.75));
  return { score, matched, missing, seniority };
}
