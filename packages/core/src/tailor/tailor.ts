import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { Profile } from "../profile/schema.js";
import { TailorPlan } from "./plan.js";
import { checkPlan, type CheckedPlan } from "../truth/check.js";

export const DEFAULT_MODEL = process.env.CV_FORGE_MODEL ?? "claude-opus-5-5";

const SYSTEM = `You tailor a software engineer's CV to one job posting.

You are given the engineer's master profile as JSON. Every fact you use must come from it.

Rules:
- Never invent or inflate anything: no new skills, tools, numbers, employers, titles, dates, team sizes or responsibilities.
- Each bullet you return must reference an existing bulletId from the same role, and keep every number of the original exactly.
- You may reorder bullets, drop weak ones (keep at least 3 per role and every role), and reword a bullet so the posting's own vocabulary appears, but only where the original bullet already shows that thing.
- Skills: only names from that skill group in the profile, most relevant to the posting first. Drop irrelevant ones if the list is long.
- Summary: 3 to 4 sentences, only claims from summary.claims, list which claim ids you used. Lead with what this posting cares about most.
- Gaps: list each must-have the profile does not show, honestly. Do not paper over gaps.
- Cover note: under 180 words, plain and specific, first person, mentions one or two concrete results from the profile that fit the posting. No flattery, no clichés.
- Write in clear international English. Keep roles in the profile's order.`;

export interface TailorResult extends CheckedPlan {
  model: string;
  usage: { input_tokens: number; output_tokens: number };
}

export async function tailor(
  profile: Profile,
  postingText: string,
  opts: { client?: Anthropic; model?: string } = {},
): Promise<TailorResult> {
  const client = opts.client ?? new Anthropic();
  const model = opts.model ?? DEFAULT_MODEL;

  const response = await client.beta.messages.parse({
    model,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort: "high", format: betaZodOutputFormat(TailorPlan) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: `<profile>\n${JSON.stringify(profile, null, 2)}\n</profile>` },
          { type: "text", text: `<job_posting>\n${postingText}\n</job_posting>\n\nTailor the CV for this posting.` },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal") throw new Error("The model declined this posting.");
  if (response.stop_reason === "max_tokens") throw new Error("The tailoring response was cut off; try again.");
  const plan = response.parsed_output;
  if (!plan) throw new Error("The model returned no valid tailoring plan.");

  return {
    ...checkPlan(profile, plan),
    model,
    usage: { input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens },
  };
}
