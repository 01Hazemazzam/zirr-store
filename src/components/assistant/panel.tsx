"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { ArrowUp, RotateCcw, Square, X } from "lucide-react";
import type { AssistantMessage } from "@/lib/ai/types";
import { pick, type Locale } from "@/lib/i18n";
import { assistant, orderStatus } from "@/lib/i18n/assistant";
import { common } from "@/lib/i18n/common";
import { day, money } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Price } from "../shop/price";
import { Button } from "../ui/button";

export type PanelProps = { locale: Locale; isOpen: boolean; onClose: () => void; question: { text: string; id: number } | null; suggestions: string[]; supportEmail: string };

function Parts({ message, locale, onNavigate }: { message: AssistantMessage; locale: Locale; onNavigate: () => void }) {
  const t = assistant[locale];
  const card = "overflow-hidden rounded-lg bg-white";
  return message.parts.map((part, i) => {
    switch (part.type) {
      case "text":
        return <p key={i} dir="auto" className="whitespace-pre-wrap leading-relaxed">{part.text}</p>;
      case "data-notice": {
        const r = part.data.reason;
        return <p key={i} className="text-sm text-muted-foreground">{r === "limit" ? t.basicLimit : r === "error" ? t.basicError : t.basic}</p>;
      }
      case "data-products":
        return (
          <ul key={i} className="order-last flex flex-col gap-2">
            {part.data.items.map((p) => (
              <li key={p.id} className={card}>
                <Link href={`/${locale}/product/${p.slug}`} onClick={onNavigate} className="group flex items-center gap-4 p-2 pe-4">
                  <span className="relative size-20 shrink-0 overflow-hidden rounded-md bg-wall">{p.image && <Image src={p.image} alt="" fill sizes="80px" className="object-cover transition-transform duration-700 group-hover:scale-105" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{pick(p, "name", locale)}</span>
                    <span className="block text-sm leading-snug text-muted-foreground">{pick(p, "tagline", locale)}</span>
                    <Price price={p.price} was={p.compare_at_price} locale={locale} className="mt-1 text-[0.95rem]" />
                    {!p.in_stock && <span className="block text-sm text-muted-foreground">{common[locale].outOfStock}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        );
      case "data-compare":
        return (
          <div key={i} className={cn(card, "order-last overflow-x-auto")} tabIndex={0} role="region" aria-label={t.versus}>
            <table className="w-full min-w-[22rem] text-start text-sm">
              <thead>
                <tr><td className="p-3" />{part.data.items.map((p) => <th key={p.id} scope="col" className="p-3 text-start align-bottom font-semibold"><Link href={`/${locale}/product/${p.slug}`} onClick={onNavigate} className="underline decoration-border underline-offset-4 hover:decoration-current">{pick(p, "name", locale)}</Link></th>)}</tr>
              </thead>
              <tbody>
                <tr className="border-t"><th scope="row" className="p-3 text-start font-normal text-muted-foreground">{t.price}</th>{part.data.items.map((p) => <td key={p.id} className="p-3 font-medium tabular-nums"><bdi>{money(p.price, locale)}</bdi></td>)}</tr>
                {part.data.rows.map((r) => <tr key={r.label_en} className="border-t"><th scope="row" className="p-3 text-start font-normal text-muted-foreground">{pick(r, "label", locale)}</th>{r.values.map((v, k) => <td key={k} className="p-3">{v ? v.split("\u0000")[locale === "ar" ? 0 : 1] : "–"}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        );
      case "data-orders":
        return (
          <ul key={i} className="order-last flex flex-col gap-2">
            {part.data.items.map((o) => (
              <li key={o.id} className={card}>
                <Link href={`/${locale}/account/orders/${o.number}`} onClick={onNavigate} className="block p-4">
                  <span className="flex justify-between gap-4 font-medium"><span>{t.order} <bdi>{o.number}</bdi></span><span className="text-sea">{orderStatus[locale][o.status as keyof (typeof orderStatus)["ar"]]}</span></span>
                  <span className="mt-1 flex justify-between gap-4 text-sm text-muted-foreground"><span>{day(o.placed_at, locale)}</span><bdi className="tabular-nums">{money(o.total, locale)}</bdi></span>
                  <span className="mt-1 block text-sm">{o.items.map((x) => `${x.quantity} × ${pick(x, "name", locale)}`).join(locale === "ar" ? "، " : ", ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        );
      default:
        return null;
    }
  });
}

export function AssistantPanel({ locale, isOpen, onClose, question, suggestions, supportEmail }: PanelProps) {
  const t = assistant[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const conversation = useRef<string | null>(null);
  const loaded = useRef(false);
  const asked = useRef(0);
  const [draft, setDraft] = useState("");

  const transport = useMemo(() => new DefaultChatTransport<AssistantMessage>({
    api: "/api/assistant",
    prepareSendMessagesRequest: ({ messages, body }) => {
      const last = messages.at(-1);
      const text = last?.parts.map((p) => (p.type === "text" ? p.text : "")).join("") ?? "";
      // The server keeps the history itself, so only the new message travels.
      return { body: { ...body, message: text, locale } };
    },
  }), [locale]);
  const { messages, setMessages, sendMessage, status, stop, error, regenerate, clearError } = useChat<AssistantMessage>({
    transport,
    onData: (part) => { if (part.type === "data-conversation") conversation.current = part.data.id; },
  });
  const busy = status === "submitted" || status === "streaming";

  const send = (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    setDraft("");
    void sendMessage({ text: clean.slice(0, 600) }, { body: { conversation: conversation.current } });
  };

  const onOpen = useEffectEvent(async () => {
    if (!loaded.current) {
      loaded.current = true;
      try {
        const r = await fetch("/api/assistant", { cache: "no-store" });
        const d = (await r.json()) as { id: string | null; messages: AssistantMessage[] };
        if (d.id) { conversation.current = d.id; setMessages(d.messages); }
      } catch { /* A new conversation starts instead. */ }
    }
    if (question && question.id !== asked.current) { asked.current = question.id; send(question.text); }
    input.current?.focus();
  });
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (isOpen && !el.open) { el.showModal(); void onOpen(); }
    if (!isOpen && el.open) el.close();
  }, [isOpen]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [messages, status]);

  const restart = () => { void stop(); setMessages([]); clearError(); conversation.current = null; input.current?.focus(); };
  const last = messages.at(-1);
  const waiting = busy && !(last?.role === "assistant" && last.parts.some((p) => p.type === "text" && p.text));
  const icon = "inline-flex size-11 items-center justify-center rounded-full transition-colors duration-300 hover:bg-foreground/8 [&_svg]:size-5";

  return (
    <dialog ref={dialog} aria-labelledby="assistant-title" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className="assistant-panel m-0 ms-auto h-dvh max-h-none w-full max-w-none bg-oak text-foreground backdrop:bg-foreground/40 open:flex open:flex-col sm:w-[30rem] md:my-3 md:me-3 md:h-[calc(100dvh-1.5rem)] md:rounded-2xl">
      <header className="flex items-center justify-between gap-2 py-3 pe-3 ps-6">
        <h2 id="assistant-title" className="text-xl font-semibold">{t.title}</h2>
        <div className="flex">
          {messages.length > 0 && <button type="button" className={icon} onClick={restart} aria-label={t.restart} title={t.restart}><RotateCcw aria-hidden /></button>}
          <button type="button" className={icon} onClick={() => dialog.current?.close()} aria-label={common[locale].close}><X aria-hidden /></button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">
        {messages.length === 0 && !busy ? (
          <div className="flex min-h-full flex-col justify-end gap-6 pb-2">
            <p className="text-2xl font-medium leading-snug">{t.intro}</p>
            <ul className="flex flex-col items-start gap-2">
              {suggestions.map((s) => <li key={s}><button type="button" onClick={() => send(s)} className="rounded-2xl bg-white px-5 py-3 text-start transition-colors duration-300 hover:bg-sea-soft">{s}</button></li>)}
            </ul>
          </div>
        ) : (
          <ol className="flex flex-col gap-6" role="log" aria-live="polite" aria-busy={busy}>
            {messages.map((m) => (
              <li key={m.id} className={cn("flex flex-col gap-3", m.role === "user" && "max-w-[85%] self-start rounded-2xl rounded-ss-md bg-primary px-5 py-3 text-primary-foreground")}>
                <span className="sr-only">{m.role === "user" ? t.you : t.title}</span>
                <Parts message={m} locale={locale} onNavigate={() => dialog.current?.close()} />
              </li>
            ))}
            {waiting && <li className="animate-pulse text-muted-foreground">{t.thinking}</li>}
          </ol>
        )}
        {error && (
          <div role="alert" className="mt-5 flex flex-wrap items-center gap-3 rounded-lg bg-white p-4">
            <p className="flex-1 text-destructive">{error.message.includes("too_many") ? t.tooMany : t.failed}</p>
            <Button size="sm" variant="secondary" onClick={() => { clearError(); void regenerate({ body: { conversation: conversation.current } }); }}>{t.retry}</Button>
          </div>
        )}
        <div ref={end} />
      </div>

      <form className="px-4 pb-4 sm:px-6 sm:pb-5" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
        <div className="flex items-end gap-2 rounded-[1.75rem] bg-white p-1.5 ps-5 has-[textarea:focus-visible]:outline-3 has-[textarea:focus-visible]:outline-ring">
          <label htmlFor="assistant-input" className="sr-only">{t.inputLabel}</label>
          <textarea id="assistant-input" ref={input} dir="auto" rows={1} maxLength={600} value={draft} placeholder={t.placeholder} onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft); } }}
            className="field-sizing-content max-h-36 min-h-11 flex-1 resize-none bg-transparent py-2.5 leading-normal outline-none placeholder:text-muted-foreground" />
          {busy ? <Button size="icon" aria-label={t.stop} onClick={() => void stop()}><Square aria-hidden /></Button> : <Button size="icon" type="submit" aria-label={t.send} disabled={!draft.trim()}><ArrowUp aria-hidden /></Button>}
        </div>
        <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">{t.privacy}{supportEmail && <> <a className="underline underline-offset-4" href={`mailto:${supportEmail}`}>{t.human}</a></>}</p>
      </form>
    </dialog>
  );
}
