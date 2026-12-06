# cv-forge

Personal platform that tailors a CV to each job posting without ever inventing facts, and (coming next) finds verified, low-competition openings.

## What works now (milestone 1)

- `data/profile.json`: the master profile. Every bullet, skill and summary claim has an id. Facts not yet confirmed are marked `"status": "unconfirmed"` and flagged whenever they are used.
- `pnpm cv:render`: prints the master CV to a two-page Letter PDF in the original Google Docs layout.
- `pnpm cv:tailor posting.txt`: asks Claude for a tailoring plan, runs the truth check, and writes
  `out/review.md` (each proposed change, every truth-check finding, skill gaps, a cover note) and `out/cv.pdf`.
  Use `--accept all` to print the CV with every proposed change applied.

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
