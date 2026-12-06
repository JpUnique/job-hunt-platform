import { existsSync, readFileSync, writeFileSync } from "node:fs";

export const STATUSES = ["saved", "applied", "replied", "interview", "offer", "rejected", "no-reply", "withdrawn"] as const;
export type Status = (typeof STATUSES)[number];

export interface Application {
  id: string;
  company: string;
  title: string;
  url: string;
  source: string;
  status: Status;
  appliedAt?: string;
  lastContactAt?: string;
  cvFile?: string; // exact PDF sent
  contact?: string;
  notes: string[];
  history: { at: string; status: Status; note?: string }[];
}

const FOLLOW_UP_DAYS = [7, 14];
const NO_REPLY_AFTER_DAYS = 21;
const days = (a: string, now: Date) => (now.getTime() - new Date(a).getTime()) / 864e5;

export class Tracker {
  apps: Application[];
  constructor(private path: string) {
    this.apps = existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as Application[]) : [];
  }

  add(a: Omit<Application, "id" | "status" | "notes" | "history"> & { status?: Status }, now = new Date()): Application {
    const status = a.status ?? "saved";
    const app: Application = {
      ...a,
      id: `${a.company}-${a.title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60) + `-${this.apps.length + 1}`,
      status,
      notes: [],
      history: [{ at: now.toISOString(), status }],
      appliedAt: status === "applied" ? now.toISOString() : a.appliedAt,
    };
    this.apps.push(app);
    return app;
  }

  setStatus(id: string, status: Status, note?: string, now = new Date()) {
    const app = this.apps.find((a) => a.id === id);
    if (!app) throw new Error(`No application ${id}`);
    app.status = status;
    if (status === "applied" && !app.appliedAt) app.appliedAt = now.toISOString();
    if (["replied", "interview", "offer", "rejected"].includes(status)) app.lastContactAt = now.toISOString();
    app.history.push({ at: now.toISOString(), status, note });
    if (note) app.notes.push(note);
  }

  /** Applications that need a follow-up today, and ones to mark as no reply. */
  due(now = new Date()): { followUp: Application[]; markNoReply: Application[] } {
    const waiting = this.apps.filter((a) => a.status === "applied" && a.appliedAt);
    const followUps = this.apps.flatMap((a) => a.history.filter((h) => h.note?.startsWith("Followed up")).map(() => a.id));
    return {
      followUp: waiting.filter((a) => {
        const d = days(a.appliedAt!, now);
        const done = followUps.filter((id) => id === a.id).length;
        return FOLLOW_UP_DAYS.some((t, i) => d >= t && done <= i) && d < NO_REPLY_AFTER_DAYS;
      }),
      markNoReply: waiting.filter((a) => days(a.appliedAt!, now) >= NO_REPLY_AFTER_DAYS),
    };
  }

  /** Reply rate per source and per company, fed back into job ranking. */
  replyRates(): { source: Record<string, number>; company: Record<string, number> } {
    const sent = this.apps.filter((a) => a.appliedAt);
    const replied = (a: Application) => a.history.some((h) => ["replied", "interview", "offer", "rejected"].includes(h.status));
    const rate = (key: (a: Application) => string) => {
      const groups = new Map<string, { n: number; r: number }>();
      for (const a of sent) {
        const g = groups.get(key(a)) ?? { n: 0, r: 0 };
        g.n += 1;
        g.r += replied(a) ? 1 : 0;
        groups.set(key(a), g);
      }
      return Object.fromEntries([...groups].filter(([, g]) => g.n >= 2).map(([k, g]) => [k, g.r / g.n]));
    };
    return { source: rate((a) => a.source), company: rate((a) => a.company.toLowerCase()) };
  }

  save() {
    writeFileSync(this.path, JSON.stringify(this.apps, null, 2));
  }
}
