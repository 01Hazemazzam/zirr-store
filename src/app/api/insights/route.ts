import { z } from "zod";
import { askBasic, askWithModel } from "@/lib/analytics/ask";
import { readPeriod } from "@/lib/analytics/period";
import { getReport } from "@/lib/analytics/queries";
import { snapshot } from "@/lib/analytics/snapshot";
import { getModel } from "@/lib/ai/provider";
import { systemDb } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/supabase/server";

export const maxDuration = 45;
const body = z.object({ question: z.string().trim().min(2).max(300), locale: z.enum(["ar", "en"]), from: z.string(), to: z.string(), scope: z.enum(["all", "demo", "real"]) });

export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer || viewer.role === "customer") return Response.json({ error: "not_allowed" }, { status: 403 });
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const { question, locale, from, to, scope } = parsed.data;
  const hit = async (key: string, limit: number, seconds: number) => (await systemDb().rpc("hit_rate_limit", { p_key: key, p_limit: limit, p_window_seconds: seconds })).data === true;
  // Every demo visitor shares one account, so its limit is wider.
  if (!(await hit(`insights:${viewer.id}`, viewer.role === "admin" ? 60 : 200, 3600))) return Response.json({ error: "too_many" }, { status: 429 });

  const facts = snapshot(await getReport(readPeriod({ from, to }), scope), locale);
  const model = getModel();
  if (model && (await hit("assistant:day", Number(process.env.AI_DAILY_LIMIT) || 300, 86400))) {
    try {
      const answer = await askWithModel(model, question, facts, locale);
      if (answer) return Response.json(answer);
      console.error(JSON.stringify({ at: "api/insights", message: "answer rejected: figure not in the facts" }));
    } catch (e) {
      console.error(JSON.stringify({ at: "api/insights", message: e instanceof Error ? e.message : "provider failed" }));
    }
  }
  return Response.json(askBasic(question, facts, locale));
}
