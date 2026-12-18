import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { isAuthConfigured, createSessionToken, SESSION_COOKIE_NAME, SESSION_COOKIE_MAX_AGE_SECONDS } from "@/lib/auth";

export const runtime = "nodejs";

/** Lets the client (and the login page) check whether a login is required at all. */
export async function GET() {
  return NextResponse.json({ configured: isAuthConfigured() });
}

/** Constant-time string comparison; pads to equal length first so a length mismatch alone can't short-circuit the timing. */
function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  const maxLength = Math.max(aBuf.length, bBuf.length, 1);
  const aPadded = Buffer.concat([aBuf], maxLength);
  const bPadded = Buffer.concat([bBuf], maxLength);
  return aBuf.length === bBuf.length && timingSafeEqual(aPadded, bPadded);
}

export async function POST(request: NextRequest) {
  const expectedUsername = process.env.APP_USERNAME;
  const expectedPassword = process.env.APP_PASSWORD;
  if (!expectedUsername || !expectedPassword) {
    return NextResponse.json({ error: "Login isn't configured on this server." }, { status: 501 });
  }

  let body: { username?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const username = body.username ?? "";
  const password = body.password ?? "";

  const valid = safeEqual(username, expectedUsername) && safeEqual(password, expectedPassword);
  if (!valid) {
    return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE_NAME, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
  });
  return response;
}
