import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parseProfile } from "../src/profile/schema.js";
import { checkPlan, mentions } from "../src/truth/check.js";
import { diffPlan, applyAccepted } from "../src/tailor/review.js";
import type { TailorPlan } from "../src/tailor/plan.js";

const profile = parseProfile(JSON.parse(readFileSync(new URL("../../../data/profile.json", import.meta.url), "utf8")));

const base = (): TailorPlan => ({
  posting: { title: "Senior Full-stack Engineer", company: "Acme", mustHaves: ["TypeScript", "Rust"], niceToHaves: ["GraphQL"], keywords: ["React", "Rust", "GraphQL", "Stripe"] },
  summary: { text: profile.summary.text, usedClaimIds: ["years", "frontend"] },
  skills: [{ groupId: "frontend", items: ["TypeScript", "React", "Next.js"] }],
  roles: profile.roles.map((r) => ({ roleId: r.id, bullets: r.bullets.map((b) => ({ bulletId: b.id, text: b.text })) })),
  gaps: [{ requirement: "Rust", note: "Not in profile" }],
  coverNote: { subject: "Application", body: "I built idempotent Stripe refunds that cut support tickets by 80%." },
});

describe("truth check", () => {
  it("passes an unchanged plan with no violations", () => {
    const { findings } = checkPlan(profile, base());
    expect(findings.filter((f) => f.severity === "violation")).toEqual([]);
  });

  it("reverts a bullet that inflates a number", () => {
    const p = base();
    p.roles[1]!.bullets[3]!.text = "Built a refund workflow with Stripe, cutting support tickets by 95%.";
    const { plan, findings } = checkPlan(profile, p);
    expect(findings.some((f) => f.where === "bullet ea-refunds" && f.severity === "violation")).toBe(true);
    expect(plan.roles[1]!.bullets[3]!.text).toBe(profile.roles[1]!.bullets[3]!.text);
  });

  it("reverts a bullet that claims a posting skill the profile lacks", () => {
    const p = base();
    p.roles[0]!.bullets[0]!.text = profile.roles[0]!.bullets[0]!.text.replace("Go,", "Go, Rust,");
    const { plan, findings } = checkPlan(profile, p);
    expect(findings.some((f) => f.message.includes('"Rust"'))).toBe(true);
    expect(plan.roles[0]!.bullets[0]!.text).not.toContain("Rust");
  });

  it("removes skills that are not in the profile and warns on unconfirmed ones", () => {
    const p = base();
    p.skills = [{ groupId: "backend", items: ["Go", "Rust", "Python"] }];
    const { plan, findings } = checkPlan(profile, p);
    expect(plan.skills[0]!.items).toEqual(["Go", "Python"]);
    expect(findings.some((f) => f.severity === "warning" && f.message.includes("Python"))).toBe(true);
  });

  it("rejects bullets moved to another role or invented ids", () => {
    const p = base();
    p.roles[0]!.bullets.push({ bulletId: "ea-refunds", text: "x" }, { bulletId: "made-up", text: "Led 40 engineers" });
    const { plan } = checkPlan(profile, p);
    expect(plan.roles[0]!.bullets.map((b) => b.bulletId)).not.toContain("made-up");
    expect(plan.roles[0]!.bullets.map((b) => b.bulletId)).not.toContain("ea-refunds");
  });

  it("flags a cover note that claims a missing skill", () => {
    const p = base();
    p.coverNote.body = "I have shipped Rust services for years.";
    const { findings } = checkPlan(profile, p);
    expect(findings.some((f) => f.where === "cover note")).toBe(true);
  });

  it("matches whole words only", () => {
    expect(mentions("Built with Go and React", "Go")).toBe(true);
    expect(mentions("Built a Google login", "Go")).toBe(false);
  });
});

describe("review", () => {
  it("applies only accepted changes", () => {
    const p = base();
    p.roles[1]!.bullets.reverse();
    p.roles[1]!.bullets[0]!.text = p.roles[1]!.bullets[0]!.text.replace("Optimised", "Improved");
    const changes = diffPlan(profile, p);
    expect(changes.map((c) => c.id)).toEqual(expect.arrayContaining(["order:ea", "reword:ea-images-tests", "skills:frontend"]));
    const doc = applyAccepted(profile, p, new Set(["order:ea"]));
    expect(doc.roles[1]!.bullets[0]).toBe(profile.roles[1]!.bullets[4]!.text);
    const doc2 = applyAccepted(profile, p, new Set(["order:ea", "reword:ea-images-tests"]));
    expect(doc2.roles[1]!.bullets[0]).toMatch(/^Improved/);
  });
});
