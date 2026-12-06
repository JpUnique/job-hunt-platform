import type { Job } from "./types.js";

export type Eligibility = "yes" | "no" | "unclear";

/** Phrases that exclude a candidate based in Lagos, Nigeria. */
const EXCLUDES = [
  /\b(us|u\.s\.|united states|usa)[- ]?(only|based( only)?|residents? only)\b/i,
  /\bmust (be|reside|live) (located |based )?in (the )?(us|u\.s\.|united states|usa|canada|uk|united kingdom|eu|europe|germany|india|latam|latin america)\b/i,
  /\b(authori[sz]ed|eligible|legally able) to work in (the )?(us|u\.s\.|united states|usa|uk|united kingdom|canada|eu)\b/i,
  /\b(us|u\.s\.) (citizens?|persons?|green card)\b/i,
  /\bsecurity clearance\b/i,
  /\b(eu|uk|europe|canada|latam|india|apac)[- ](only|based only)\b/i,
  /\bremote\s*\((us|usa|u\.s\.|united states|canada|uk|europe|eu|latam|india)( only)?\)/i,
  /\bvisa sponsorship is not available\b.*\bon-?site\b/i,
];
const INCLUDES = [/\b(worldwide|anywhere|global(ly)?|any (country|location)|all countries)\b/i, /\b(africa|nigeria|lagos|emea|gmt\s?[+±]\s?[0-3]\b|wat|cet)\b/i];

/** Can a Lagos-based engineer actually be hired for this role? */
export function eligibilityForLagos(job: Job): { result: Eligibility; reason: string } {
  const text = `${job.location}\n${job.title}\n${job.description}`;
  const inc = INCLUDES.find((r) => r.test(text));
  const exc = EXCLUDES.find((r) => r.test(text));
  // The structured location field is the most reliable signal, so an exclusion there wins.
  const locExc = EXCLUDES.find((r) => r.test(job.location));
  if (locExc) return { result: "no", reason: `Location rule excludes Nigeria: "${job.location.match(locExc)![0]}".` };
  if (exc && !inc) return { result: "no", reason: `Location rule excludes Nigeria: "${text.match(exc)![0]}".` };
  if (exc && inc) return { result: "unclear", reason: `Mixed signals: "${text.match(exc)![0]}" but also "${text.match(inc)![0]}".` };
  if (inc) return { result: "yes", reason: `Open to "${text.match(inc)![0]}".` };
  if (job.remote === false || (!job.remote && job.location && !/remote/i.test(job.location))) {
    return { result: "no", reason: `On-site in ${job.location}.` };
  }
  return { result: "unclear", reason: "Remote, but the posting does not say which countries it hires from." };
}
