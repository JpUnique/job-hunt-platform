import { z } from "zod";

/**
 * The master profile is the single source of truth. Every line that can appear
 * in a tailored CV is a fact here, with a stable id. Tailoring may only reorder,
 * select, and reword these facts; it can never add new ones.
 */

/** A fact JP has not yet confirmed. The truth check warns when one is used. */
export const Verification = z.enum(["confirmed", "unconfirmed"]);

export const Bullet = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  text: z.string().min(1),
  /** Skills and keywords this bullet is evidence for (used for matching). */
  skills: z.array(z.string()).default([]),
  /** Numbers in the text. A rewrite must keep exactly these numbers. */
  metrics: z.array(z.string()).default([]),
  status: Verification.default("confirmed"),
});

export const Role = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  company: z.string(),
  start: z.string(), // display text, e.g. "March 2026"
  end: z.string(), // e.g. "Present"
  bullets: z.array(Bullet).min(1),
});

export const SkillGroup = z.object({
  id: z.string(),
  label: z.string(),
  items: z.array(
    z.object({ name: z.string(), status: Verification.default("confirmed") }),
  ),
});

export const Project = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string(),
  roleId: z.string().optional(),
  problem: z.string().optional(),
  built: z.array(z.string()).default([]),
  outcomes: z.array(z.string()).default([]),
  stack: z.array(z.string()).default([]),
  links: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
  media: z.array(z.object({ kind: z.enum(["image", "video"]), src: z.string(), alt: z.string() })).default([]),
});

export const Profile = z.object({
  name: z.string(),
  location: z.string(),
  phone: z.string(),
  email: z.string().email(),
  links: z.array(z.object({ label: z.string(), url: z.string().url() })),
  summary: z.object({
    text: z.string(),
    /** Claims the summary is allowed to make; rewrites are checked against these. */
    claims: z.array(z.object({ id: z.string(), text: z.string(), status: Verification.default("confirmed") })),
  }),
  skills: z.array(SkillGroup),
  roles: z.array(Role).min(1),
  education: z.array(z.object({ id: z.string(), text: z.string(), dates: z.string() })),
  certifications: z.array(z.string()).default([]),
  projects: z.array(Project).default([]),
});

export type Profile = z.infer<typeof Profile>;
export type Role = z.infer<typeof Role>;
export type Bullet = z.infer<typeof Bullet>;
export type SkillGroup = z.infer<typeof SkillGroup>;

export function parseProfile(input: unknown): Profile {
  return Profile.parse(input);
}

/** All facts by id, for lookups by the tailor and the truth check. */
export function indexBullets(p: Profile): Map<string, { role: Role; bullet: Bullet }> {
  const m = new Map<string, { role: Role; bullet: Bullet }>();
  for (const role of p.roles) for (const bullet of role.bullets) {
    if (m.has(bullet.id)) throw new Error(`Duplicate bullet id: ${bullet.id}`);
    m.set(bullet.id, { role, bullet });
  }
  return m;
}
