import { readFileSync, writeFileSync } from "node:fs";
import { parseProfile } from "../profile/schema";
import { documentFromProfile } from "../render/document";
import { renderCvHtml } from "../render/cvHtml";
import { htmlToPdf } from "../render/pdf";

const [profilePath = "../../data/profile.json", out = "cv.pdf"] = process.argv.slice(2);
const profile = parseProfile(JSON.parse(readFileSync(profilePath, "utf8")));
const html = renderCvHtml(documentFromProfile(profile));
writeFileSync(out.replace(/\.pdf$/, ".html"), html);
const { pdf, pages } = await htmlToPdf(html);
writeFileSync(out, pdf);
console.log(`Wrote ${out} (${pages} pages)`);
