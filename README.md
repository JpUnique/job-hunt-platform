# cv-forge

Personal platform that tailors a CV to each job posting without ever inventing facts, and (coming next) finds verified, low-competition openings.

## What works now (milestone 1)

- `data/profile.json`: the master profile. Every bullet, skill and summary claim has an id. Facts not yet confirmed are marked `"status": "unconfirmed"` and flagged whenever they are used.
- `pnpm cv:render`: prints the master CV to a two-page Letter PDF in the original Google Docs layout.
- `pnpm cv:tailor posting.txt`: asks Claude for a tailoring plan, runs the truth check, and writes
  `out/review.md` (each proposed change, every truth-check finding, skill gaps, a cover note) and `out/cv.pdf`.
  Use `--accept all` to print the CV with every proposed change applied.

## Job finder (milestones 3 and 4)

`pnpm jobs:scan` pulls postings from the companies in `data/watchlist.json` (Greenhouse, Lever, Ashby boards, or any careers page that publishes schema.org JobPosting data, robots.txt respected), plus Remotive and the monthly Hacker News "Who is hiring" thread. It then:

- removes duplicates, keeping the company's own listing;
- runs the trust check (`packages/core/src/jobs/trust.ts`): fee or payment requests, chat-app-only contacts, personal-email-only contacts, missing company, too-good-to-be-true pay, stale or closed postings, reposts and long-open roles (tracked in `data/job-history.json`), vague descriptions;
- checks whether someone in Lagos can actually be hired (US-only, EU-only, work-authorisation and clearance rules are hidden);
- scores skill fit against the profile and the chance of a reply;
- writes `out/shortlist.md` with every reason shown, and lists what was hidden and why.

Recruiter posts from X, LinkedIn or WhatsApp are not scraped: paste them in and they go through the same checks (`fromPastedPost`).

## The truth check (`packages/core/src/truth/check.ts`)

Runs on every model output, in code, not in the prompt:

- bullets must point at an existing bullet of the same role; invented or moved bullets are removed;
- a rewrite may not add a number or drop one of the original metrics;
- a rewrite may not mention a posting keyword that the original bullet does not show;
- skills must already be in that profile group;
- the summary and cover note may not use numbers or posting keywords the profile does not hold.

Violations revert to the original wording and are listed in the review.

## Setup

```
pnpm install
cp .env.example .env   # or: ant auth login
pnpm test
pnpm cv:render
```

Fonts: the layout uses Calibri; on Linux install Carlito (metrically identical).
