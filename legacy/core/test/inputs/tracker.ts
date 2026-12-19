import type { Case } from "../fixtureRunner";

const day = (d: number) => `2026-12-${String(d).padStart(2, "0")}T00:00:00.000Z`;
const add = (company: string, title: string, source: string) => ({ op: "add", now: day(1), app: { company, title, url: "u", source, status: "applied" } });
const due = (d: number) => ({ op: "due", now: day(d) });

export const trackerCases: Case[] = [
  { name: "follow-ups at 7 and 14 days, no reply at 21", fn: "tracker.scenario", input: { ops: [
    add("Acme", "Engineer", "greenhouse"), due(5), due(8),
    { op: "setStatus", id: "acme-engineer-1", status: "applied", note: "Followed up by email", now: day(8) },
    due(10), due(15), due(22),
  ] } },
  { name: "reply rates by source", fn: "tracker.scenario", input: { ops: [
    add("A", "x", "hn"), add("B", "x", "hn"),
    { op: "setStatus", id: "a-x-1", status: "interview", now: day(2) },
    { op: "replyRates" },
  ] } },
];
