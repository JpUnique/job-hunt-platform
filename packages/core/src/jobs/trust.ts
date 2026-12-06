import type { Job } from "./types.js";

export type Verdict = "ok" | "warn" | "hide";
export interface TrustResult {
  score: number; // 0-100, higher = more trustworthy
  verdict: Verdict;
  reasons: string[]; // why points were taken off, or why it is hidden
  responseScore: number; // 0-100, likelihood of hearing back
  responseReasons: string[];
}

export interface History {
  /** How many times the same company + title was seen before, with first-seen date. */
  timesSeen?: number;
  firstSeen?: string;
  /** Share of past applications from this source / company that got any reply (0-1). */
  sourceReplyRate?: number;
  companyReplyRate?: number;
  /** JP marked this company as ghosting before. */
  reportedGhost?: boolean;
}

const FREE_MAIL = /@(gmail|yahoo|ymail|hotmail|outlook|live|aol|proton(mail)?|icloud|mail|gmx|yandex)\./i;
const PAYMENT = /\b(registration|training|processing|application|onboarding|equipment|starter kit|visa)\s+fee\b|\bpay (a|the|for) (fee|training|kit|equipment)\b|\bsend (us )?(your )?(bank|account) details\b|\bpurchase (your own )?(laptop|equipment)\b|\bgift ?cards?\b|\bcrypto(currency)? payment to (start|begin)\b/i;
const CHAT_ONLY = /\b(telegram|whatsapp|signal|wechat)\b.{0,40}\b(contact|message|text|reach|dm|apply)\b|\b(contact|message|text|reach|dm|apply)\b.{0,40}\b(telegram|whatsapp|signal|wechat)\b/i;
const TOO_GOOD = /\b(earn|make) \$?\d[\d,]* (per|a|\/) ?(day|week)\b|\bno experience (needed|required)\b|\bget paid (daily|weekly) to\b|\bunlimited earning/i;
const INTERVIEW = /\b(interview process|hiring process|interview stages|what to expect|technical interview|take-home)\b/i;
const TECH = /\b(react|next\.?js|typescript|javascript|node|go(lang)?|python|java|rust|ruby|postgres|mysql|mongo|redis|aws|gcp|azure|kubernetes|docker|graphql|rest|api|sql)\b/i;

const daysSince = (iso: string, now: Date) => (now.getTime() - new Date(iso).getTime()) / 864e5;
const domainOf = (u?: string) => {
  try {
    return u ? new URL(u).hostname.replace(/^www\./, "") : undefined;
  } catch {
    return undefined;
  }
};
const sameOrg = (a?: string, b?: string) => !!a && !!b && (a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`));
const ATS_HOSTS = /(greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|smartrecruiters\.com|recruitee\.com|bamboohr\.com|personio\.|teamtailor\.com|breezy\.hr|jobs\.ashby)/i;

/**
 * Spam, scam and ghost-job check. Pure function: same job + history + date
 * always gives the same result, and every deduction carries a reason.
 */
export function assessTrust(job: Job, history: History = {}, now = new Date()): TrustResult {
  let score = 100;
  const reasons: string[] = [];
  let hardHide = false;
  const text = `${job.title}\n${job.description}`;
  const hide = (r: string) => {
    hardHide = true;
    reasons.push(r);
  };
  const minus = (n: number, r: string) => {
    score -= n;
    reasons.push(r);
  };

  // Scam signals: hidden outright.
  if (PAYMENT.test(text)) hide("Asks for a fee, payment, bank details or equipment purchase.");
  if (CHAT_ONLY.test(text) && job.contactEmails.length === 0 && !job.applyUrl) hide("Only contact is a chat app (Telegram, WhatsApp, Signal).");
  if (!job.company.trim()) minus(35, "No company named.");
  if (TOO_GOOD.test(text)) minus(30, "Pay or promise that sounds too good to be true.");

  // Identity: does the contact or apply link belong to the company?
  const applyDomain = domainOf(job.applyUrl ?? job.url);
  const freeMail = job.contactEmails.filter((e) => FREE_MAIL.test(e));
  if (freeMail.length && freeMail.length === job.contactEmails.length) {
    minus(job.companyDomain ? 30 : 40, `Contact is only a personal email (${freeMail[0]}).`);
  }
  if (job.companyDomain && job.contactEmails.length && !job.contactEmails.some((e) => sameOrg(e.split("@")[1], job.companyDomain))) {
    if (!freeMail.length) minus(15, "Contact email domain does not match the company.");
  }
  if ((job.source === "pasted" || job.source === "hn") && !job.companyDomain && !ATS_HOSTS.test(applyDomain ?? "")) {
    minus(15, "Could not verify a company website.");
  }

  // Ghost-job signals.
  const posted = job.postedAt ?? job.updatedAt;
  if (!posted) minus(10, "No posting date.");
  else {
    const age = daysSince(posted, now);
    if (age > 60) minus(40, `Posted ${Math.round(age)} days ago.`);
    else if (age > 30) minus(25, `Posted ${Math.round(age)} days ago.`);
    else if (age > 14) minus(8, `Posted ${Math.round(age)} days ago.`);
  }
  const validThrough = job.description.match(/Valid through: (\S+)/)?.[1];
  if (validThrough && new Date(validThrough) < now) hide(`Closed on ${validThrough.slice(0, 10)}.`);
  if ((history.timesSeen ?? 0) >= 3) minus(25, `Reposted ${history.timesSeen} times since ${history.firstSeen?.slice(0, 10) ?? "earlier"}.`);
  if (history.firstSeen && daysSince(history.firstSeen, now) > 75) minus(20, `Open for ${Math.round(daysSince(history.firstSeen, now))} days.`);
  if (history.reportedGhost) minus(30, "You marked this company as not replying before.");

  // Vagueness.
  if (job.description.length < 400) minus(15, "Very short description.");
  if (!TECH.test(text)) minus(10, "Names no concrete technologies.");

  score = Math.max(0, Math.min(100, score));
  const verdict: Verdict = hardHide || score < 40 ? "hide" : score < 70 ? "warn" : "ok";

  // Likelihood of a reply (separate from trust).
  let rs = 40;
  const rr: string[] = [];
  const plus = (n: number, r: string) => {
    rs += n;
    rr.push(r);
  };
  if (["greenhouse", "lever", "ashby", "workable", "careers-page"].includes(job.source)) plus(15, "Listed on the company's own hiring system.");
  if (posted && daysSince(posted, now) <= 7) plus(15, "Posted in the last 7 days.");
  else if (posted && daysSince(posted, now) <= 14) plus(8, "Posted in the last 14 days.");
  if (job.poster) plus(10, `Posted by a named person (${job.poster}).`);
  if (job.salary || /\$\s?\d|\b\d{2,3}k\b|USD|EUR|GBP/i.test(job.description)) plus(8, "States a salary.");
  if (INTERVIEW.test(job.description)) plus(5, "Describes the interview process.");
  if (history.companyReplyRate !== undefined) plus(Math.round((history.companyReplyRate - 0.2) * 40), `This company replied to ${Math.round(history.companyReplyRate * 100)}% of past applications.`);
  else if (history.sourceReplyRate !== undefined) plus(Math.round((history.sourceReplyRate - 0.15) * 30), `${Math.round(history.sourceReplyRate * 100)}% reply rate from this source so far.`);
  const responseScore = Math.max(0, Math.min(100, hardHide ? 0 : rs));

  return { score, verdict, reasons, responseScore, responseReasons: rr };
}
