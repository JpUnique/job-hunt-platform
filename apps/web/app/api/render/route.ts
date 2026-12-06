import { applyAccepted, renderCvHtml, htmlToPdf, documentFromProfile, type TailorPlan } from "@cv-forge/core";
import { loadProfile } from "@/lib/data";

export const runtime = "nodejs";

/** Prints the CV with only the accepted changes. With no plan, prints the master CV. */
export async function POST(req: Request) {
  const { plan, accepted, filename } = (await req.json()) as { plan?: TailorPlan; accepted?: string[]; filename?: string };
  const profile = loadProfile();
  const doc = plan ? applyAccepted(profile, plan, new Set(accepted ?? [])) : documentFromProfile(profile);
  const { pdf, pages } = await htmlToPdf(renderCvHtml(doc));
  const name = (filename ?? `${profile.name.replace(/\s+/g, "_")}_CV`).replace(/[^\w.-]+/g, "_");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${name}.pdf"`,
      "x-page-count": String(pages),
    },
  });
}
