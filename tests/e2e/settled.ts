import type { Page } from "@playwright/test";

/**
 * Waits until the page has loaded, answers to clicks and has stopped loading files.
 * "networkidle" is not used: it never comes when a visit cancels links that were being prefetched.
 */
export const settled = (page: Page) =>
  page.waitForFunction(() => {
    const w = window as unknown as { seen?: number; since?: number };
    const n = performance.getEntriesByType("resource").filter((e) => e.name.startsWith(location.origin)).length;
    if (w.seen !== n) { w.seen = n; w.since = Date.now(); return false; }
    const control = document.querySelector("main button, main a, form button, button, a");
    return document.readyState === "complete" && !!control && Object.keys(control).some((k) => k.startsWith("__react")) && Date.now() - w.since! > 500;
  }, null, { polling: 100 });
