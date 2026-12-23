import "server-only";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

/**
 * The only file that knows which AI company is used. To add another, install its AI SDK package
 * and add a case. Returns null when no key is set, and callers then use basic mode.
 */
export function getModel(): LanguageModel | null {
  const provider = process.env.AI_PROVIDER || "google";
  switch (provider) {
    case "google": {
      const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
      return apiKey ? createGoogleGenerativeAI({ apiKey })(process.env.AI_MODEL || "gemini-flash-latest") : null;
    }
    default:
      console.error(JSON.stringify({ at: "ai/provider", message: `Unknown AI_PROVIDER "${provider}"` }));
      return null;
  }
}
