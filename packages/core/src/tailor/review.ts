import type { Profile } from "../profile/schema.js";
import { indexBullets } from "../profile/schema.js";
import type { CvDocument } from "../render/document.js";
import { documentFromProfile } from "../render/document.js";
import type { TailorPlan } from "./plan.js";

/** One reviewable change. JP accepts or rejects each by id. */
export interface Change {
  id: string;
  kind: "summary" | "skills" | "reword" | "reorder" | "drop";
  where: string;
  before: string;
  after: string;
}

/** Lists every difference between the master CV and the tailored plan. */
export function diffPlan(profile: Profile, plan: TailorPlan): Change[] {
  const changes: Change[] = [];
  if (plan.summary.text.trim() !== profile.summary.text.trim()) {
    changes.push({ id: "summary", kind: "summary", where: "Professional summary", before: profile.summary.text, after: plan.summary.text });
  }
  for (const g of profile.skills) {
    const t = plan.skills.find((s) => s.groupId === g.id);
    const before = g.items.map((i) => i.name).join(", ");
    const after = t ? t.items.join(", ") : "(group removed)";
    if (before !== after) changes.push({ id: `skills:${g.id}`, kind: "skills", where: `Skills: ${g.label}`, before, after });
  }
  const bullets = indexBullets(profile);
  for (const role of profile.roles) {
    const t = plan.roles.find((r) => r.roleId === role.id);
    const where = `${role.company}`;
    const kept = t?.bullets.map((b) => b.bulletId) ?? [];
    const originalOrder = role.bullets.map((b) => b.id).filter((id) => kept.includes(id));
    if (kept.join() !== originalOrder.join()) {
      changes.push({
        id: `order:${role.id}`,
        kind: "reorder",
        where,
        before: originalOrder.map((id) => short(bullets.get(id)!.bullet.text)).join("\n"),
        after: kept.map((id) => short(bullets.get(id)!.bullet.text)).join("\n"),
      });
    }
    for (const b of role.bullets) {
      const nb = t?.bullets.find((x) => x.bulletId === b.id);
      if (!nb) changes.push({ id: `drop:${b.id}`, kind: "drop", where, before: b.text, after: "(left out)" });
      else if (nb.text.trim() !== b.text.trim()) changes.push({ id: `reword:${b.id}`, kind: "reword", where, before: b.text, after: nb.text });
    }
  }
  return changes;
}

const short = (s: string) => (s.length > 70 ? `${s.slice(0, 67)}...` : s);

/** Builds the CV from the master profile plus only the changes JP accepted. */
export function applyAccepted(profile: Profile, plan: TailorPlan, accepted: Set<string>): CvDocument {
  const doc = documentFromProfile(profile);
  if (accepted.has("summary")) doc.summary = plan.summary.text;
  doc.skills = profile.skills.map((g) => {
    const t = plan.skills.find((s) => s.groupId === g.id);
    const items = accepted.has(`skills:${g.id}`) ? (t?.items ?? []) : g.items.map((i) => i.name);
    return { label: g.label, items };
  }).filter((g) => g.items.length > 0);
  doc.roles = profile.roles.map((role, i) => {
    const t = plan.roles.find((r) => r.roleId === role.id);
    let ids = role.bullets.map((b) => b.id);
    if (t && accepted.has(`order:${role.id}`)) {
      const planned = t.bullets.map((b) => b.bulletId);
      ids = [...planned, ...ids.filter((id) => !planned.includes(id))];
    }
    ids = ids.filter((id) => !accepted.has(`drop:${id}`));
    const bullets = ids.map((id) => {
      const nb = t?.bullets.find((b) => b.bulletId === id);
      const orig = role.bullets.find((b) => b.id === id)!;
      return nb && accepted.has(`reword:${id}`) ? nb.text : orig.text;
    });
    return { ...doc.roles[i]!, bullets };
  });
  return doc;
}
