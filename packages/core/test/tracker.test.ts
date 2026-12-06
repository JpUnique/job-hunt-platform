import { describe, it, expect } from "vitest";
import { Tracker } from "../src/tracker/tracker.js";

describe("tracker", () => {
  it("schedules follow-ups at 7 and 14 days and flags no reply at 21", () => {
    const t = new Tracker("/nonexistent/apps.json");
    const a = t.add({ company: "Acme", title: "Engineer", url: "u", source: "greenhouse", status: "applied" }, new Date("2026-12-01"));
    expect(t.due(new Date("2026-12-05")).followUp).toHaveLength(0);
    expect(t.due(new Date("2026-12-08")).followUp).toHaveLength(1);
    t.setStatus(a.id, "applied", "Followed up by email", new Date("2026-12-08"));
    expect(t.due(new Date("2026-12-10")).followUp).toHaveLength(0);
    expect(t.due(new Date("2026-12-15")).followUp).toHaveLength(1);
    expect(t.due(new Date("2026-12-22")).markNoReply).toHaveLength(1);
  });
  it("computes reply rates by source", () => {
    const t = new Tracker("/nonexistent/apps.json");
    const a = t.add({ company: "A", title: "x", url: "u", source: "hn", status: "applied" });
    t.add({ company: "B", title: "x", url: "u", source: "hn", status: "applied" });
    t.setStatus(a.id, "interview");
    expect(t.replyRates().source.hn).toBe(0.5);
  });
});
