import type { TailorPlan } from "../../src/tailor/plan";
import { profile, type Case } from "../fixtureRunner";

const base = (): TailorPlan => ({
  posting: { title: "Senior Full-stack Engineer", company: "Acme", mustHaves: ["TypeScript", "Rust"], niceToHaves: ["GraphQL"], keywords: ["React", "Rust", "GraphQL", "Stripe"] },
  summary: { text: profile.summary.text, usedClaimIds: ["years", "frontend"] },
  skills: [{ groupId: "frontend", items: ["TypeScript", "React", "Next.js"] }],
  roles: profile.roles.map((r) => ({ roleId: r.id, bullets: r.bullets.map((b) => ({ bulletId: b.id, text: b.text })) })),
  gaps: [{ requirement: "Rust", note: "Not in profile" }],
  coverNote: { subject: "Application", body: "I built idempotent Stripe refunds that cut support tickets by 80%." },
});

const withPlan = (edit: (p: TailorPlan) => void) => {
  const p = base();
  edit(p);
  return p;
};
const check = (name: string, edit: (p: TailorPlan) => void): Case => ({ name, fn: "truth.checkPlan", input: { plan: withPlan(edit) } });
const reordered = () =>
  withPlan((p) => {
    p.roles[1]!.bullets.reverse();
    p.roles[1]!.bullets[0]!.text = p.roles[1]!.bullets[0]!.text.replace("Optimised", "Improved");
  });

export const truthCases: Case[] = [
  check("unchanged plan passes", () => {}),
  check("inflated number is reverted", (p) => {
    p.roles[1]!.bullets[3]!.text = "Built a refund workflow with Stripe, cutting support tickets by 95%.";
  }),
  check("claiming a missing posting skill is reverted", (p) => {
    p.roles[0]!.bullets[0]!.text = profile.roles[0]!.bullets[0]!.text.replace("Go,", "Go, Rust,");
  }),
  check("unknown skill removed, unconfirmed skill warned", (p) => {
    p.skills = [{ groupId: "backend", items: ["Go", "Rust", "Python"] }];
  }),
  check("moved and invented bullets are rejected", (p) => {
    p.roles[0]!.bullets.push({ bulletId: "ea-refunds", text: "x" }, { bulletId: "made-up", text: "Led 40 engineers" });
  }),
  check("cover note claiming a missing skill is flagged", (p) => {
    p.coverNote.body = "I have shipped Rust services for years.";
  }),
  check("duplicate bullet, unknown role and unknown skill group are removed", (p) => {
    p.roles[0]!.bullets.push({ ...p.roles[0]!.bullets[0]! });
    p.roles.push({ roleId: "ghost", bullets: [] });
    p.skills.push({ groupId: "ghost", items: ["Go"] });
  }),
  check("several invented numbers are reported in order, in summary and cover note too", (p) => {
    p.roles[1]!.bullets[3]!.text += " Saved 1,000 hours, 3x faster, 95 % uptime, 3x.";
    p.summary.text += " Led 40 engineers, 12+ services.";
    p.coverNote.body = "I cut costs by 70% and led 9 people.";
  }),
  check("posting terms with symbols, and the company name in a cover note", (p) => {
    p.posting = { title: "C++ Engineer", company: "Kafka Inc", mustHaves: ["C++", "C#"], niceToHaves: [".NET"], keywords: ["Kafka", " Rust ", "x"] };
    p.summary.text += " Writes C++ and .NET.";
    p.coverNote.body = "Dear Kafka team, I know C#.";
  }),
  { name: "mentions a whole word", fn: "truth.mentions", input: { text: "Built with Go and React", term: "Go" } },
  { name: "ignores a partial word", fn: "truth.mentions", input: { text: "Built a Google login", term: "Go" } },
  { name: "diff lists order, reword and skills", fn: "tailor.diffPlan", input: { plan: reordered() } },
  { name: "applies only the accepted order", fn: "tailor.applyAccepted", input: { plan: reordered(), accepted: ["order:ea"] } },
  { name: "applies accepted order and reword", fn: "tailor.applyAccepted", input: { plan: reordered(), accepted: ["order:ea", "reword:ea-images-tests"] } },
];
