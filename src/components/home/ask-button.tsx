"use client";

import { useAssistant } from "../assistant/provider";
import { Button, type ButtonProps } from "../ui/button";

export function AskButton({ question, ...props }: ButtonProps & { question?: string }) {
  const { open } = useAssistant();
  return <Button {...props} onClick={() => open(question)} />;
}
