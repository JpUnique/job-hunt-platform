/**
 * Usage: pnpm cv:tailor <posting.txt> [--accept all|none] [--out dir]
 * Writes plan.json, review.md (every change and every truth-check finding),
 * and a draft PDF with the accepted changes. Default accepts nothing, so the
 * draft equals the master CV until JP approves changes in review.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseProfile } from "../profile/schema.js";
import { tailor } from "../tailor/tailor.js";
import { diffPlan, applyAccepted } from "../tailor/review.js";
import { renderCvHtml } from "../render/cvHtml.js";
import { htmlToPdf } from "../render/pdf.js";

const args = process.argv.slice(2);
const postingPath = args[0];
if (!postingPath) throw new Error("Give the path to a job posting text file.");
const flag = (name: string, dflt: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1]! : dflt;
};
const outDir = flag("out", "out");
const acceptMode = flag("accept", "none");
const profile = parseProfile(JSON.parse(readFileSync(flag("profile", "../../data/profile.json"), "utf8")));

const result = await tailor(profile, readFileSync(postingPath, "utf8"));
const changes = diffPlan(profile, result.plan);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "plan.json"), JSON.stringify(result, null, 2));

const md = [
  `# ${result.plan.posting.title} at ${result.plan.posting.company}`,
  "",
  "## Truth check",
  ...(result.findings.length ? result.findings.map((f) => `- **${f.severity}** (${f.where}): ${f.message}`) : ["- No problems found."]),
  "",
  "## Gaps (must-haves the profile does not show)",
  ...(result.plan.gaps.length ? result.plan.gaps.map((g) => `- **${g.requirement}**: ${g.note}`) : ["- None."]),
  "",
  "## Proposed changes",
  ...changes.flatMap((c) => [`### ${c.id} (${c.where})`, "", "Before:", "", `> ${c.before.replace(/\n/g, "\n> ")}`, "", "After:", "", `> ${c.after.replace(/\n/g, "\n> ")}`, ""]),
  "## Cover note",
  "",
  `Subject: ${result.plan.coverNote.subject}`,
  "",
  result.plan.coverNote.body,
  "",
  `_Model ${result.model}, ${result.usage.input_tokens} input and ${result.usage.output_tokens} output tokens._`,
].join("\n");
writeFileSync(join(outDir, "review.md"), md);

const accepted = new Set(acceptMode === "all" ? changes.map((c) => c.id) : []);
const html = renderCvHtml(applyAccepted(profile, result.plan, accepted));
const { pdf, pages } = await htmlToPdf(html);
writeFileSync(join(outDir, "cv.pdf"), pdf);
console.log(`${changes.length} changes proposed, ${result.findings.length} findings. Wrote ${outDir}/review.md and cv.pdf (${pages} pages).`);
if (pages > 2) console.warn("Warning: the CV runs past two pages. Drop a bullet or two in review.");
