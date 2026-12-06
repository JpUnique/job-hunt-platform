/** Browser-safe tracker types (no Node imports), shared with the web app. */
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
