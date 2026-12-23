"use client";

import { createContext, use, useCallback, useMemo, useState } from "react";
import type { Locale } from "@/lib/i18n";
import type { AssistantSettings } from "@/lib/catalog/queries";
import { AssistantPanel } from "./panel";

type AssistantState = { open: (question?: string) => void; enabled: boolean };
const Context = createContext<AssistantState | null>(null);

export function AssistantProvider({ locale, settings, supportEmail, children }: { locale: Locale; settings: AssistantSettings; supportEmail: string; children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [question, setQuestion] = useState<{ text: string; id: number } | null>(null);
  const open = useCallback((text?: string) => {
    setQuestion(text ? { text, id: Date.now() } : null);
    setOpen(true);
  }, []);
  const value = useMemo(() => ({ open, enabled: settings.enabled }), [open, settings.enabled]);
  return (
    <Context value={value}>
      {children}
      {settings.enabled && <AssistantPanel locale={locale} isOpen={isOpen} onClose={() => setOpen(false)} question={question} suggestions={locale === "ar" ? settings.suggestions_ar : settings.suggestions_en} supportEmail={supportEmail} />}
    </Context>
  );
}

export function useAssistant() {
  const c = use(Context);
  if (!c) throw new Error("useAssistant needs AssistantProvider");
  return c;
}
