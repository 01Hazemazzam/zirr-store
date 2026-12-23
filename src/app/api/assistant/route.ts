import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { createUIMessageStream, createUIMessageStreamResponse, type ModelMessage } from "ai";
import { z } from "zod";
import { runAssistant } from "@/lib/ai/assistant";
import { basicAnswer } from "@/lib/ai/basic";
import { getModel } from "@/lib/ai/provider";
import { comparison, createToolbox } from "@/lib/ai/tools";
import type { AssistantMessage, AssistantParts } from "@/lib/ai/types";
import { getSettings, listProducts } from "@/lib/catalog/queries";
import { cairoDay } from "@/lib/format";
import type { Json } from "@/lib/database.types";
import { systemDb } from "@/lib/supabase/admin";
import { getShopper, type Viewer } from "@/lib/supabase/server";

export const maxDuration = 60;

const body = z.object({ message: z.string().trim().min(1).max(600), locale: z.enum(["ar", "en"]), conversation: z.uuid().nullish() });
const VISITOR = "visitor";
const HISTORY = 12;

async function visitorToken() {
  const jar = await cookies();
  const v = jar.get(VISITOR)?.value;
  if (v && z.uuid().safeParse(v).success) return v;
  const fresh = crypto.randomUUID();
  jar.set(VISITOR, fresh, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return fresh;
}

/** A conversation belongs to an account, or to one browser while signed out. */
async function findConversation(id: string, viewer: Viewer | null, visitor: string) {
  const q = systemDb().from("conversations").select("id").eq("id", id).eq("kind", "shop");
  const { data } = await (viewer ? q.eq("user_id", viewer.id) : q.eq("visitor_token", visitor).is("user_id", null)).maybeSingle();
  return data?.id ?? null;
}

async function allowed(key: string, limit: number, seconds: number) {
  const { data, error } = await systemDb().rpc("hit_rate_limit", { p_key: key, p_limit: limit, p_window_seconds: seconds });
  if (error) throw new Error(`rate limit: ${error.message}`);
  return data;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return Response.json({ error: "bad_origin" }, { status: 403 });
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const { message, locale } = parsed.data;

  const [viewer, visitor, settings, head] = await Promise.all([getShopper(), visitorToken(), getSettings(), headers()]);
  if (!settings.assistant.enabled) return Response.json({ error: "disabled" }, { status: 404 });

  const ip = createHash("sha256").update(head.get("x-forwarded-for")?.split(",")[0].trim() || "local").digest("hex").slice(0, 24);
  if (!(await allowed(`assistant:ip:${ip}`, 200, 3600))) return Response.json({ error: "too_many" }, { status: 429 });

  const db = systemDb();
  let conversation = parsed.data.conversation ? await findConversation(parsed.data.conversation, viewer, visitor) : null;
  if (!conversation) {
    const { data, error } = await db.from("conversations").insert({ user_id: viewer?.id ?? null, visitor_token: viewer ? null : visitor, locale }).select("id").single();
    if (error) throw new Error(`conversation: ${error.message}`);
    conversation = data.id;
  }
  const conversationId = conversation;
  const { data: past } = await db.from("messages").select("role, content").eq("conversation_id", conversationId).order("id", { ascending: false }).limit(HISTORY);
  const history = (past ?? []).reverse() as { role: "user" | "assistant"; content: string }[];
  await db.from("messages").insert({ conversation_id: conversationId, role: "user", content: message });

  let model = getModel();
  let why: AssistantParts["notice"]["reason"] = model ? undefined : "no_key";
  if (model) {
    const [mine, everyone] = [await allowed(`assistant:who:${viewer?.id ?? visitor}`, 20, 3600), await allowed("assistant:day", Number(process.env.AI_DAILY_LIMIT) || 300, 86400)];
    if (!mine || !everyone) { model = null; why = "limit"; }
  }

  const stream = createUIMessageStream<AssistantMessage>({
    async execute({ writer }) {
      writer.write({ type: "start" });
      writer.write({ type: "data-conversation", data: { id: conversationId }, transient: true });
      const refs: { products?: string[]; compare?: string[]; orders?: string[] } = {};
      const toolbox = createToolbox({
        viewer, locale,
        emit(kind, data) {
          if (kind === "products") { const d = data as AssistantParts["products"]; refs.products = d.items.map((p) => p.slug); writer.write({ type: "data-products", id: "products", data: d }); }
          if (kind === "compare") { const d = data as AssistantParts["compare"]; refs.compare = d.items.map((p) => p.slug); writer.write({ type: "data-compare", id: "compare", data: d }); }
          if (kind === "orders") { const d = data as AssistantParts["orders"]; refs.orders = d.items.map((o) => o.number); writer.write({ type: "data-orders", id: "orders", data: d }); }
        },
      });

      let text = "";
      let started = false;
      const write = (delta: string) => {
        if (!started) { writer.write({ type: "text-start", id: "answer" }); started = true; }
        text += delta;
        writer.write({ type: "text-delta", id: "answer", delta });
      };
      let mode: "ai" | "basic" = "basic";
      if (model) {
        const messages: ModelMessage[] = [...history.map((m) => ({ role: m.role, content: m.content })), { role: "user", content: message }];
        try {
          await runAssistant({ model, toolbox, locale, history: messages, today: cairoDay(), write, signal: request.signal });
          mode = "ai";
        } catch (e) {
          if (request.signal.aborted) return;
          console.error(JSON.stringify({ at: "api/assistant", message: e instanceof Error ? e.message : "provider failed" }));
          if (text) mode = "ai"; else why = "error";
        }
      }
      if (mode === "basic") {
        writer.write({ type: "data-notice", id: "notice", data: { mode, reason: why } });
        write(await basicAnswer({ message, earlier: history.filter((m) => m.role === "user").map((m) => m.content), locale, toolbox, supportEmail: settings.store.support_email }));
      }
      if (started) writer.write({ type: "text-end", id: "answer" });
      await db.from("messages").insert({ conversation_id: conversationId, role: "assistant", content: text.slice(0, 8000), mode, data: refs as Json });
      await db.from("conversations").update({ locale }).eq("id", conversationId);
      writer.write({ type: "finish" });
    },
    onError: (e) => {
      console.error(JSON.stringify({ at: "api/assistant", message: e instanceof Error ? e.message : String(e) }));
      return "failed";
    },
  });
  return createUIMessageStreamResponse({ stream });
}

/** The latest conversation, with product cards rebuilt from today's prices. */
export async function GET() {
  const headersOut = { "Cache-Control": "private, no-store" };
  const viewer = await getShopper();
  const visitor = (await cookies()).get(VISITOR)?.value;
  if (!viewer && !z.uuid().safeParse(visitor).success) return Response.json({ id: null, messages: [] }, { headers: headersOut });
  const db = systemDb();
  const q = db.from("conversations").select("id").eq("kind", "shop").gt("updated_at", new Date(Date.now() - 7 * 86400_000).toISOString());
  const { data: c } = await (viewer ? q.eq("user_id", viewer.id) : q.eq("visitor_token", visitor!).is("user_id", null)).order("updated_at", { ascending: false }).limit(1).maybeSingle();
  if (!c) return Response.json({ id: null, messages: [] }, { headers: headersOut });
  const { data: rows } = await db.from("messages").select("id, role, content, data, mode").eq("conversation_id", c.id).order("id", { ascending: false }).limit(40);
  const { items } = await listProducts({ limit: 48 });
  const known = (slugs?: string[]) => (slugs ?? []).map((s) => items.find((p) => p.slug === s)).filter((p) => p !== undefined);
  const messages = (rows ?? []).reverse().map((m) => {
    const d = m.data as { products?: string[]; compare?: string[] };
    const products = known(d.products), compared = known(d.compare);
    return {
      id: String(m.id), role: m.role,
      parts: [
        ...(products.length ? [{ type: "data-products", id: "products", data: { items: products } }] : []),
        ...(compared.length > 1 ? [{ type: "data-compare", id: "compare", data: { items: compared, rows: comparison(compared) } }] : []),
        { type: "text", text: m.content },
      ],
    } as AssistantMessage;
  });
  return Response.json({ id: c.id, messages }, { headers: headersOut });
}
