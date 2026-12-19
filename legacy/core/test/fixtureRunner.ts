// Maps each fixture "fn" name to the TypeScript implementation. The Python port
// needs the same names, so both sides replay identical cases from /fixtures.
import { readFileSync } from "node:fs";
import { parseProfile } from "../src/profile/schema";
import { checkPlan, mentions } from "../src/truth/check";
import { diffPlan, applyAccepted } from "../src/tailor/review";
import { parseGreenhouse } from "../src/jobs/sources/greenhouse";
import { parseLever } from "../src/jobs/sources/lever";
import { parseAshby } from "../src/jobs/sources/ashby";
import { parseRemotive } from "../src/jobs/sources/remotive";
import { parseHnComment } from "../src/jobs/sources/hn";
import { parseJobPostingJsonLd } from "../src/jobs/sources/careersPage";
import { fromPastedPost } from "../src/jobs/sources/pasted";
import { parseRobots } from "../src/jobs/http";
import { htmlToText } from "../src/jobs/text";
import { assessTrust } from "../src/jobs/trust";
import { eligibilityForLagos } from "../src/jobs/eligibility";
import { rankJobs } from "../src/jobs/rank";
import { Tracker } from "../src/tracker/tracker";

export const FIXTURES = new URL("../../../fixtures/", import.meta.url);
export const profile = parseProfile(JSON.parse(readFileSync(new URL("profile.json", FIXTURES), "utf8")));

export interface Case { name: string; fn: string; input: any; expected?: unknown }

function trackerScenario(ops: any[]) {
  const t = new Tracker("/nonexistent/apps.json");
  return ops.map((o) => {
    if (o.op === "add") return t.add(o.app, new Date(o.now));
    if (o.op === "setStatus") return t.setStatus(o.id, o.status, o.note, new Date(o.now)) ?? null;
    if (o.op === "due") return t.due(new Date(o.now));
    if (o.op === "replyRates") return t.replyRates();
    throw new Error(`Unknown tracker op ${o.op}`);
  });
}

const fns: Record<string, (i: any) => unknown> = {
  "truth.checkPlan": (i) => checkPlan(profile, structuredClone(i.plan)),
  "truth.mentions": (i) => mentions(i.text, i.term),
  "tailor.diffPlan": (i) => diffPlan(profile, structuredClone(i.plan)),
  "tailor.applyAccepted": (i) => applyAccepted(profile, structuredClone(i.plan), new Set<string>(i.accepted)),
  "sources.greenhouse": (i) => parseGreenhouse(i.company, i.data),
  "sources.lever": (i) => parseLever(i.company, i.data),
  "sources.ashby": (i) => parseAshby(i.company, i.data),
  "sources.remotive": (i) => parseRemotive(i.data),
  "sources.hn": (i) => parseHnComment(i.item),
  "sources.jsonld": (i) => parseJobPostingJsonLd(i.html, i.url),
  "sources.pasted": (i) => fromPastedPost(i),
  "http.parseRobots": (i) => parseRobots(i.text),
  "text.htmlToText": (i) => htmlToText(i.html),
  "trust.assess": (i) => assessTrust(i.job, i.history, new Date(i.now)),
  "eligibility.lagos": (i) => eligibilityForLagos(i.job),
  "rank.jobs": (i) => rankJobs(profile, i.jobs, () => ({}), new Date(i.now)),
  "tracker.scenario": (i) => trackerScenario(i.ops),
};

/** Runs a case and returns plain JSON, so absent and undefined fields compare equal. */
export function run(c: Case): unknown {
  const fn = fns[c.fn];
  if (!fn) throw new Error(`Unknown fixture fn ${c.fn}`);
  return JSON.parse(JSON.stringify(fn(c.input)));
}
