import { chromium } from "playwright-core";
import { existsSync } from "node:fs";

const CANDIDATES = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].filter((p): p is string => Boolean(p));

export function findChrome(): string {
  const found = CANDIDATES.find((p) => existsSync(p));
  if (!found) throw new Error("Chrome not found. Set CHROME_PATH to your Chrome or Chromium binary.");
  return found;
}

/** Prints the CV HTML to a Letter-size PDF. Returns the PDF bytes and its page count. */
export async function htmlToPdf(html: string): Promise<{ pdf: Buffer; pages: number }> {
  const browser = await chromium.launch({ executablePath: findChrome() });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const pdf = await page.pdf({ format: "Letter", preferCSSPageSize: true, printBackground: true });
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    return { pdf, pages };
  } finally {
    await browser.close();
  }
}
