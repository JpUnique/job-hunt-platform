import type { Profile } from "../profile/schema.js";
import { indexBullets } from "../profile/schema.js";
import type { TailorPlan } from "../tailor/plan.js";

export type Severity = "violation" | "warning";
export interface Finding {
  severity: Severity;
  where: string; // e.g. "bullet ea-refunds", "skills", "summary", "cover note"
  message: string;
}

export interface CheckedPlan {
  plan: TailorPlan; // with every violation reverted or removed
  findings: Finding[];
}

const NUMBER = /\d[\d,.]*\s*(?:%|x|\+)?/gi;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#./ ]/g, " ").replace(/\s+/g, " ").trim();
const numbersIn = (s: string) =>
  new Set((s.match(NUMBER) ?? []).map((n) => n.replace(/\s+/g, "").replace(/[.,]$/, "").toLowerCase()));

/** Does `term` appear in `text` as a whole word or phrase? */
export function mentions(text: string, term: string): boolean {
  const t = norm(term);
  if (!t) return false;
  const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(norm(text));
}

/** Everything the profile states, as one searchable text. */
function profileCorpus(p: Profile): string {
  return [
    p.summary.text,
    ...p.summary.claims.map((c) => c.text),
    ...p.skills.flatMap((g) => g.items.map((i) => i.name)),
    ...p.roles.flatMap((r) => [r.title, r.company, ...r.bullets.flatMap((b) => [b.text, ...b.skills])]),
    ...p.education.map((e) => `${e.text} ${e.dates}`),
    ...p.certifications,
    ...p.projects.flatMap((x) => [x.name, x.tagline, ...x.built, ...x.outcomes, ...x.stack]),
  ].join("\n");
}

/** Posting terms the profile never mentions: a rewrite must not introduce them. */
function foreignTerms(plan: TailorPlan, corpus: string): string[] {
  const terms = [...plan.posting.keywords, ...plan.posting.mustHaves, ...plan.posting.niceToHaves];
  return [...new Set(terms.map((t) => t.trim()).filter((t) => t.length > 1 && !mentions(corpus, t)))];
}

/**
 * Deterministic guardrail run on every model output. Anything that adds a fact
 * the profile does not hold is reverted to the original wording or removed, and
 * reported. Use of unconfirmed facts is allowed but reported as a warning.
 */
export function checkPlan(profile: Profile, input: TailorPlan): CheckedPlan {
  const findings: Finding[] = [];
  const plan: TailorPlan = structuredClone(input);
  const corpus = profileCorpus(profile);
  const foreign = foreignTerms(plan, corpus);
  const bullets = indexBullets(profile);
  const companyAndTitle = [plan.posting.company, plan.posting.title].filter(Boolean);

  // Roles and bullets
  const seen = new Set<string>();
  plan.roles = plan.roles.filter((r) => {
    if (!profile.roles.some((pr) => pr.id === r.roleId)) {
      findings.push({ severity: "violation", where: `role ${r.roleId}`, message: "Role is not in the profile; removed." });
      return false;
    }
    return true;
  });
  for (const role of plan.roles) {
    role.bullets = role.bullets.filter((b) => {
      const src = bullets.get(b.bulletId);
      const where = `bullet ${b.bulletId}`;
      if (!src || src.role.id !== role.roleId) {
        findings.push({ severity: "violation", where, message: "Bullet is not in this role in the profile; removed." });
        return false;
      }
      if (seen.has(b.bulletId)) {
        findings.push({ severity: "violation", where, message: "Bullet used twice; duplicate removed." });
        return false;
      }
      seen.add(b.bulletId);

      const original = src.bullet.text;
      const problems: string[] = [];
      const srcNums = numbersIn(original);
      const newNums = numbersIn(b.text);
      for (const n of newNums) if (!srcNums.has(n)) problems.push(`adds the number "${n}"`);
      for (const m of src.bullet.metrics) if (!mentions(b.text, m) && !b.text.includes(m)) problems.push(`drops the metric "${m}"`);
      const evidence = `${original} ${src.bullet.skills.join(" ")}`;
      for (const t of foreign) if (mentions(b.text, t) && !mentions(evidence, t)) problems.push(`claims "${t}", which this bullet does not show`);

      if (problems.length) {
        findings.push({ severity: "violation", where, message: `Rewrite ${problems.join("; ")}. Kept the original wording.` });
        b.text = original;
      }
      if (src.bullet.status === "unconfirmed") {
        findings.push({ severity: "warning", where, message: "Uses a bullet JP has not confirmed yet." });
      }
      return true;
    });
  }

  // Skills: only names already in that profile group
  plan.skills = plan.skills.filter((g) => {
    const group = profile.skills.find((pg) => pg.id === g.groupId);
    if (!group) {
      findings.push({ severity: "violation", where: "skills", message: `Skill group "${g.groupId}" is not in the profile; removed.` });
      return false;
    }
    g.items = g.items.filter((name) => {
      const item = group.items.find((i) => norm(i.name) === norm(name));
      if (!item) {
        findings.push({ severity: "violation", where: "skills", message: `"${name}" is not a ${group.label} skill in the profile; removed.` });
        return false;
      }
      if (item.status === "unconfirmed") {
        findings.push({ severity: "warning", where: "skills", message: `"${item.name}" is listed but not yet confirmed by JP.` });
      }
      return true;
    });
    return g.items.length > 0;
  });

  // Summary
  {
    const problems: string[] = [];
    const allowedNums = numbersIn(corpus);
    for (const n of numbersIn(plan.summary.text)) if (!allowedNums.has(n)) problems.push(`adds the number "${n}"`);
    for (const t of foreign) if (mentions(plan.summary.text, t)) problems.push(`claims "${t}", which the profile does not show`);
    if (problems.length) {
      findings.push({ severity: "violation", where: "summary", message: `Rewrite ${problems.join("; ")}. Kept the original summary.` });
      plan.summary = { text: profile.summary.text, usedClaimIds: profile.summary.claims.map((c) => c.id) };
    }
    for (const id of plan.summary.usedClaimIds) {
      const claim = profile.summary.claims.find((c) => c.id === id);
      if (claim?.status === "unconfirmed") {
        findings.push({ severity: "warning", where: "summary", message: `Relies on "${claim.text}", not yet confirmed by JP.` });
      }
    }
  }

  // Cover note: same rules as the summary, but the company and title may appear.
  {
    const problems: string[] = [];
    const allowedNums = numbersIn(corpus);
    for (const n of numbersIn(plan.coverNote.body)) if (!allowedNums.has(n)) problems.push(`the number "${n}"`);
    for (const t of foreign) {
      if (companyAndTitle.some((c) => mentions(c, t))) continue;
      if (mentions(plan.coverNote.body, t)) problems.push(`"${t}"`);
    }
    if (problems.length) {
      findings.push({
        severity: "violation",
        where: "cover note",
        message: `Mentions ${problems.join(", ")}, not backed by the profile. Edit these out before sending.`,
      });
    }
  }

  return { plan, findings };
}
