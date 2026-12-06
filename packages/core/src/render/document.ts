import type { Profile } from "../profile/schema.js";

/**
 * What the renderer prints: a CV after tailoring. Built either straight from the
 * profile (the master CV) or from an approved tailoring plan.
 */
export interface CvDocument {
  name: string;
  contactLine: string[]; // e.g. ["Lagos, Nigeria", "+234...", "email"]
  email: string;
  links: { label: string; url: string }[];
  summary: string;
  skills: { label: string; items: string[] }[];
  roles: { title: string; company: string; start: string; end: string; bullets: string[] }[];
  education: { text: string; dates: string }[];
  certifications: string[];
}

export function documentFromProfile(p: Profile): CvDocument {
  return {
    name: p.name,
    contactLine: [p.location, p.phone],
    email: p.email,
    links: p.links,
    summary: p.summary.text,
    skills: p.skills.map((g) => ({ label: g.label, items: g.items.map((i) => i.name) })),
    roles: p.roles.map((r) => ({
      title: r.title,
      company: r.company,
      start: r.start,
      end: r.end,
      bullets: r.bullets.map((b) => b.text),
    })),
    education: p.education.map((e) => ({ text: e.text, dates: e.dates })),
    certifications: p.certifications,
  };
}
