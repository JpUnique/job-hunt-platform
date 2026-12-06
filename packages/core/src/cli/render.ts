import { readFileSync, writeFileSync } from "node:fs";
import { parseProfile } from "../profile/schema.js";
import { documentFromProfile } from "../render/document.js";
import { renderCvHtml } from "../render/cvHtml.js";
import { htmlToPdf } from "../render/pdf.js";

const [profilePath = "../../data/profile.json", out = "cv.pdf"] = process.argv.slice(2);
const profile = parseProfile(JSON.parse(readFileSync(profilePath, "utf8")));
const html = renderCvHtml(documentFromProfile(profile));
writeFileSync(out.replace(/\.pdf$/, ".html"), html);
const { pdf, pages } = await htmlToPdf(html);
writeFileSync(out, pdf);
console.log(`Wrote ${out} (${pages} pages)`);
