import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { History } from "./trust.js";

/**
 * Local history of every role seen, so reposts and long-open roles can be spotted.
 * A JSON file for now; moves to Postgres with the web app.
 */
export interface SeenRecord {
  firstSeen: string;
  lastSeen: string;
  timesSeen: number; // distinct scan days it appeared on, counting reappearances after it vanished
  lastSourceIds: string[];
  goneSince?: string;
}
export interface StoreData {
  seen: Record<string, SeenRecord>;
  ghosted: string[]; // company names JP marked as not replying
  replyRates: { source: Record<string, number>; company: Record<string, number> };
}

export class JobStore {
  data: StoreData;
  constructor(private path: string) {
    this.data = existsSync(path)
      ? (JSON.parse(readFileSync(path, "utf8")) as StoreData)
      : { seen: {}, ghosted: [], replyRates: { source: {}, company: {} } };
  }

  /** Records today's scan. A role that disappears and comes back counts as a repost. */
  recordScan(keys: Map<string, string>, now = new Date()) {
    const today = now.toISOString();
    for (const [key, sourceId] of keys) {
      const r = this.data.seen[key];
      if (!r) this.data.seen[key] = { firstSeen: today, lastSeen: today, timesSeen: 1, lastSourceIds: [sourceId] };
      else {
        const newId = !r.lastSourceIds.includes(sourceId);
        if (r.goneSince || newId) r.timesSeen += 1;
        r.lastSeen = today;
        r.goneSince = undefined;
        r.lastSourceIds = [...new Set([...r.lastSourceIds, sourceId])].slice(-10);
      }
    }
    for (const [key, r] of Object.entries(this.data.seen)) if (!keys.has(key) && !r.goneSince) r.goneSince = today;
  }

  history(key: string, company: string, source: string): History {
    const r = this.data.seen[key];
    return {
      timesSeen: r?.timesSeen,
      firstSeen: r?.firstSeen,
      reportedGhost: this.data.ghosted.some((g) => g.toLowerCase() === company.toLowerCase()),
      companyReplyRate: this.data.replyRates.company[company.toLowerCase()],
      sourceReplyRate: this.data.replyRates.source[source],
    };
  }

  save() {
    writeFileSync(this.path, JSON.stringify(this.data, null, 2));
  }
}
