# CLAUDE.md: handoff and working rules

Personal job-search platform for Johnpaul Nwaekwu (Lagos, Nigeria; full-stack engineer, B.Tech. Applied Geophysics).
Goal: never hand-tailor a CV again, and only spend time on real openings that are likely to reply.

## Backend port in progress (approved 2026-12-19)

The backend is moving to Python; the frontend stays TypeScript. `backend/` is the new Python backend (uv, FastAPI), `legacy/core/` is the TypeScript one the app still runs on, and `fixtures/` holds golden cases both must pass. Port in order (truth check first), one PR per milestone, and delete `legacy/` only at the end. Plan: `docs/plans/` on the `docs/plans` branch. Run `pnpm backend:test` and `pnpm backend:dev`.

## Non-negotiable rules

1. **Truth only.** Every line in a tailored CV, cover note or outreach message must trace back to a fact in `data/profile.json`. Reorder, trim and reword; never invent skills, numbers, employers, titles, dates, team sizes or responsibilities. Requirements the profile does not show are reported as gaps, never added. `legacy/core/src/truth/check.ts` enforces this in code; do not weaken it to make a CV "look better".
2. **Unconfirmed facts are flagged.** Items with `"status": "unconfirmed"` (currently Python, Claude Code, Cursor, and the AI-tools summary claim) produce warnings until JP confirms them. Only JP changes a status.
3. **JP approves every change** (diff screen) and **JP sends every application himself.** Never auto-submit forms or send email.
4. **Legal sources only.** Public APIs and feeds whose terms allow this use, polite rate limits, robots.txt respected. No LinkedIn/Indeed/Glassdoor scraping, no logging in as JP anywhere. Remotive: credit and link back, max 4 calls a day. We Work Remotely: do not ingest (their terms forbid storing data).
5. **Plan before building.** JP asked that new scope is planned and approved before code. Write the plan, get a yes, then build.

## What is built (all on `main`)

| Part | Where | Notes |
| --- | --- | --- |
| Master profile | `data/profile.json`, schema in `legacy/core/src/profile/schema.ts` | Every bullet has an id, skills it evidences, and its metrics |
| CV renderer | `legacy/core/src/render/` | HTML + Playwright (system Chrome) to Letter PDF matching JP's Google Docs layout: centred name/contact, blue headings with thick+thin rule, bold title/company/dates row, two pages. Font Calibri (Carlito on Linux) |
| Tailoring | `legacy/core/src/tailor/` | Claude (`claude-opus-5-5`, override with `CV_FORGE_MODEL`) returns a structured plan pointing at profile ids; `review.ts` builds the per-change diff and applies only accepted changes |
| Truth check | `legacy/core/src/truth/check.ts` | Reverts rewrites that add numbers, drop metrics, or claim posting keywords the source bullet does not show; removes unknown skills; flags cover notes |
| Job sources | `legacy/core/src/jobs/sources/` | Greenhouse, Lever, Ashby boards (watchlist in `data/watchlist.json`), careers pages via schema.org JobPosting, Remotive, HN "Who is hiring", pasted recruiter posts |
| Trust filter | `legacy/core/src/jobs/trust.ts` | Fees, chat-app-only, personal-email-only, no company, too-good pay, stale/closed/reposted roles, vague posts; separate reply-likelihood score |
| Location check | `legacy/core/src/jobs/eligibility.ts` | Hides US/EU/UK-only, work-authorisation and clearance roles for a Lagos candidate |
| Fit + ranking | `legacy/core/src/jobs/fit.ts`, `rank.ts` | Deterministic skill match, dedupe across sources preferring the company's own board |
| Tracker | `legacy/core/src/tracker/` | Statuses, follow-ups at 7 and 14 days, no-reply at 21, reply rates feed ranking |
| Web app | `frontend` (Next.js 16) | Screens: Home, Tailor a CV, Jobs (+ post checker), Tracker, Portfolio |

Storage is JSON files in `data/` for now (`job-history.json`, `applications.json`, both git-ignored). Postgres + Drizzle is the planned next step when hosting.

## Run it

Needs Node 22+, pnpm 10, Google Chrome (or `CHROME_PATH`).

```
pnpm install
cp .env.example frontend/.env.local     # put ANTHROPIC_API_KEY here, or run: ant auth login
pnpm test                               # TypeScript tests, including fixture replays
pnpm --filter @cv-forge/web dev         # http://localhost:3000
pnpm jobs:scan                          # refresh the shortlist (once a day)
pnpm cv:render                          # master CV PDF
pnpm cv:tailor path/to/posting.txt      # CLI tailoring, writes legacy/core/out/
```

Never commit `.env*` files or paste the API key into chats or issues.

## Open items

- Live test of tailoring on real postings (needs the API key on JP's machine).
- First live `jobs:scan`; tune trust/eligibility thresholds on real data. Fill `data/watchlist.json` with 10 to 30 target companies (ATS + board handle).
- Portfolio: add OyaPass screenshots/demo video and live/GitHub links to `projects[0].media` and `links`.
- JP to confirm Python usage and AI-tools wording; then flip their `status` to `confirmed`.
- .docx export (library already installed: `docx`).
- New scope awaiting an approved plan (plan: https://claude.ai/artifact/ShLxXYwv9KaHSPR8HMi2Y1, awaiting approval; first plan: https://claude.ai/artifact/4hcZp7y159MW7zFZVvozPf): geoscience/oil-and-gas CV track, research-outreach trend study (professors, PhD researchers, research-hiring companies), and big-startup trend study.

## Conventions

- TypeScript strict, extensionless relative imports (Next/Turbopack needs this), Vitest tests next to features in `legacy/core/test`.
- Keep `legacy/core` free of Next.js; browser-safe types for the web app live in files with no Node imports (see `tracker/status.ts`).
- Commit messages: imperative, explain why.
