"use client";

import { useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { analytics } from "@/lib/i18n/analytics";
import type { Answer } from "@/lib/analytics/ask";
import type { Scope } from "@/lib/analytics/types";
import { Panel } from "@/components/admin/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type State = { status: "idle" | "busy" } | { status: "error"; text: string } | { status: "done"; question: string; answer: Answer };

export function AskBox({ locale, from, to, scope }: { locale: Locale; from: string; to: string; scope: Scope }) {
  const t = analytics[locale];
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const last = useRef(0);
  const ask = async (q: string) => {
    if (q.trim().length < 2) return;
    const id = ++last.current;
    setQuestion(q);
    setState({ status: "busy" });
    try {
      const res = await fetch("/api/insights", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q.trim(), locale, from, to, scope }) });
      if (id !== last.current) return;
      if (!res.ok) return setState({ status: "error", text: res.status === 429 ? t.askLimit : t.askFailed });
      const answer = (await res.json()) as Answer;
      if (id === last.current) setState({ status: "done", question: q.trim(), answer });
    } catch {
      if (id === last.current) setState({ status: "error", text: t.askFailed });
    }
  };
  return (
    <Panel title={t.askTitle} note={t.askNote}>
      <form onSubmit={(e) => { e.preventDefault(); void ask(question); }} className="flex gap-2">
        <Input aria-label={t.askLabel} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t.askPlaceholder} maxLength={300} />
        <Button type="submit" disabled={state.status === "busy" || question.trim().length < 2}>{t.askButton}</Button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">{t.askQuestions.map((q) => <Button key={q} size="sm" variant="secondary" disabled={state.status === "busy"} onClick={() => ask(q)}>{q}</Button>)}</div>
      <div aria-live="polite">
        {state.status === "busy" && <p className="mt-5 text-muted-foreground">{t.asking}</p>}
        {state.status === "error" && <p className="mt-5 text-destructive">{state.text}</p>}
        {state.status === "done" && (
          <div className="mt-5 border-t pt-5">
            <h3 className="font-semibold">{state.question}</h3>
            <div className="mt-2 flex max-w-3xl flex-col gap-2 leading-relaxed">{state.answer.points.map((p, i) => <p key={i}>{p}</p>)}</div>
            {state.answer.facts.length > 0 && (
              <>
                <h4 className="mt-4 text-sm text-muted-foreground">{t.basedOn}</h4>
                <dl className="mt-1 grid gap-x-8 sm:grid-cols-2">{state.answer.facts.map((f) => <div key={f.id} className="flex justify-between gap-4 border-b py-2 text-[0.95rem]"><dt>{f.label}</dt><dd className="shrink-0 font-medium tabular-nums max-sm:max-w-[55%] max-sm:shrink"><bdi>{f.value}</bdi></dd></div>)}</dl>
              </>
            )}
            <p className="mt-3 text-sm text-muted-foreground">{state.answer.mode === "ai" ? t.aiMode : t.basicMode}</p>
          </div>
        )}
      </div>
    </Panel>
  );
}
