export type SourceId = "greenhouse" | "lever" | "ashby" | "workable" | "remotive" | "hn" | "careers-page" | "pasted";

/** One posting in a common shape, whatever source it came from. */
export interface Job {
  source: SourceId;
  sourceId: string; // id within that source
  company: string;
  companyDomain?: string; // verified domain when known (from the ATS board or careers page)
  title: string;
  url: string; // where JP reads it
  applyUrl?: string;
  location: string;
  remote: boolean | null;
  postedAt: string | null; // ISO date, null when the source gives none
  updatedAt: string | null;
  description: string; // plain text
  salary?: string;
  contactEmails: string[];
  /** Name of the person posting, when known (HN author, recruiter name). */
  poster?: string;
  /** Credit line required by the source's terms. */
  attribution?: string;
}

/** A company JP wants watched, with its ATS board handle. */
export interface WatchedCompany {
  name: string;
  domain?: string;
  ats: "greenhouse" | "lever" | "ashby" | "workable" | "careers-page";
  handle: string; // board token, site name, or careers-page URL
}
