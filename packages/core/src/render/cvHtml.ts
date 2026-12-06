import type { CvDocument } from "./document.js";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Splits "B.Tech. Applied Geophysics, Federal University..." into bold degree + rest. */
function educationLine(text: string): string {
  const i = text.indexOf(",");
  if (i < 0) return `<b>${esc(text)}</b>`;
  return `<b>${esc(text.slice(0, i + 1))}</b>${esc(text.slice(i + 1))}`;
}

/**
 * Reproduces JP's Google Docs CV layout: US Letter, Calibri (Carlito is the
 * metric-compatible fallback), centred name and contact lines, blue uppercase
 * section headings over a thick-and-thin double rule, a bold
 * title / company / dates row per role, and justified bullet lists.
 */
export function renderCvHtml(doc: CvDocument): string {
  const section = (title: string, body: string) => `
  <section>
    <h2>${esc(title)}</h2>
    <div class="rule"></div>
    ${body}
  </section>`;

  const skills = `<ul class="skills">${doc.skills
    .map((g) => `<li><b>${esc(g.label)}:</b> ${esc(g.items.join(", "))}</li>`)
    .join("")}</ul>`;

  const roles = doc.roles
    .map(
      (r) => `
    <div class="role">
      <div class="role-head"><span>${esc(r.title)}</span><span>${esc(r.company)}</span><span>${esc(
        `${r.start} - ${r.end}`,
      )}</span></div>
      <ul>${r.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
    </div>`,
    )
    .join("");

  const education = `<div class="edu">${doc.education
    .map((e) => `<p>${educationLine(e.text)} ${esc(e.dates)}</p>`)
    .join("")}${
    doc.certifications.length
      ? `<p><b>Certifications:</b> ${esc(doc.certifications.join(", "))}</p>`
      : ""
  }</div>`;

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(doc.name)} CV</title>
<style>
  @page { size: Letter; margin: 0.45in 0.3in 0.45in 0.3in; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Calibri, Carlito, "Liberation Sans", Arial, sans-serif; font-size: 11pt; line-height: 1.3; color: #000; }
  a { color: #1155cc; }
  header { text-align: center; }
  h1 { font-size: 15pt; margin: 0 0 10pt; letter-spacing: 0.2pt; }
  header p { margin: 0; font-size: 11pt; }
  header p.links { font-size: 10pt; }
  section { margin-top: 14pt; }
  h2 { color: #1155cc; font-size: 11pt; font-weight: bold; text-transform: uppercase; margin: 0 0 2pt; }
  .rule { border-top: 2.6pt solid #1155cc; border-bottom: 0.8pt solid #1155cc; height: 3pt; margin-bottom: 9pt; }
  .summary { text-align: justify; margin: 0; }
  ul { margin: 0; padding-left: 26pt; }
  ul.skills { list-style: disc; padding-left: 30pt; }
  ul.skills li { margin: 0 0 1pt; }
  li { text-align: justify; margin: 0 0 1.5pt; }
  li::marker { font-size: 9pt; }
  .role { margin-bottom: 14pt; break-inside: auto; }
  .role-head { display: grid; grid-template-columns: 1fr 1fr 1fr; font-weight: bold; font-size: 11pt; margin-bottom: 2pt; break-after: avoid; }
  .role-head span:nth-child(2) { text-align: center; }
  .role-head span:nth-child(3) { text-align: right; }
  .edu { padding-left: 18pt; }
  .edu p { margin: 0 0 6pt; font-size: 11pt; }
</style></head>
<body>
  <header>
    <h1>${esc(doc.name.toUpperCase())}</h1>
    <p>${doc.contactLine.map(esc).join(" | ")} | <a href="mailto:${esc(doc.email)}">${esc(doc.email)}</a></p>
    <p class="links">${doc.links.map((l) => `<a href="${esc(l.url)}">${esc(l.label)}</a>`).join(" | ")}</p>
  </header>
  ${section("Professional Summary", `<p class="summary">${esc(doc.summary)}</p>`)}
  ${section("Technologies and Languages", skills)}
  ${section("Professional Experience", roles)}
  ${section("Education and Certification", education)}
</body></html>`;
}
