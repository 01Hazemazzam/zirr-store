import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { defaultLocale, isLocale } from "./lib/i18n";
import { supabaseKey, supabaseUrl } from "./lib/env";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const first = pathname.split("/")[1];

  if (!isLocale(first)) {
    const saved = request.cookies.get("locale")?.value;
    const asks = request.headers.get("accept-language")?.slice(0, 2);
    const locale = isLocale(saved) ? saved : asks === "en" ? "en" : defaultLocale;
    return NextResponse.redirect(new URL(`/${locale}${pathname === "/" ? "" : pathname}${search}`, request.url));
  }

  let response = NextResponse.next({ request });
  // Guests have no session to refresh, so their pages stay fast.
  if (request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    const db = createServerClient(supabaseUrl(), supabaseKey(), {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (all) => {
          for (const { name, value } of all) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of all) response.cookies.set(name, value, options);
        },
      },
    });
    await db.auth.getClaims();
  }
  if (request.cookies.get("locale")?.value !== first) response.cookies.set("locale", first, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return response;
}

export const config = { matcher: ["/((?!api|_next|img|.*\\..*).*)"] };
