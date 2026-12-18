import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAuthConfigured, verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";

/**
 * Next.js 16 renamed `middleware.ts` to `proxy.ts` (same mechanism, new
 * name/export) — see node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md.
 *
 * Gates the whole app behind a single shared username/password when
 * APP_USERNAME/APP_PASSWORD are configured; otherwise the app is open, same
 * as the optional Google/Cartesia TTS engines.
 */
export async function proxy(request: NextRequest) {
  if (!isAuthConfigured()) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (pathname === "/login" || pathname.startsWith("/api/auth/")) {
    return NextResponse.next();
  }

  const authenticated = await verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!authenticated) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
