import { z } from "zod";

/**
 * What the model returns. It never writes free-form CV text: every bullet points
 * at a profile bullet id, every skill must already be in the profile, and the
 * summary lists which profile claims it relies on. The truth check enforces this.
 */
export const TailorPlan = z.object({
  posting: z.object({
    title: z.string(),
    company: z.string(),
    mustHaves: z.array(z.string()).describe("Hard requirements from the posting, short phrases"),
    niceToHaves: z.array(z.string()),
    keywords: z.array(z.string()).describe("Technologies, tools and domain terms the posting uses, as written"),
  }),
  summary: z.object({
    text: z.string().describe("Rewritten professional summary, 3 to 4 sentences"),
    usedClaimIds: z.array(z.string()),
  }),
  skills: z.array(
    z.object({
      groupId: z.string(),
      items: z.array(z.string()).describe("Subset of that group's profile skills, most relevant first"),
    }),
  ),
  roles: z.array(
    z.object({
      roleId: z.string(),
      bullets: z.array(
        z.object({
          bulletId: z.string(),
          text: z.string().describe("The bullet, reworded only if it helps match the posting"),
        }),
      ),
    }),
  ),
  gaps: z.array(
    z.object({
      requirement: z.string(),
      note: z.string().describe("Why the profile does not show this, and what JP could say honestly"),
    }),
  ),
  coverNote: z.object({
    subject: z.string(),
    body: z.string().describe("Short application email, under 180 words, first person"),
  }),
});
export type TailorPlan = z.infer<typeof TailorPlan>;
