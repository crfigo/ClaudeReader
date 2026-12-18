/**
 * Minimal shared-credential login gate: a single APP_USERNAME/APP_PASSWORD
 * pair (set via environment variables, same pattern as the TTS API keys)
 * protects the whole app. Session state is a signed, stateless cookie
 * (HMAC-SHA256 over an expiry timestamp, keyed by APP_PASSWORD) rather than
 * a database, verified via the Web Crypto API so the same code runs in
 * `src/proxy.ts` (Proxy — Next.js 16's renamed Middleware) and in Node.js
 * route handlers alike.
 */

export const SESSION_COOKIE_NAME = "cr_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const SESSION_COOKIE_MAX_AGE_SECONDS = SESSION_TTL_MS / 1000;

export function isAuthConfigured(): boolean {
  return Boolean(process.env.APP_USERNAME && process.env.APP_PASSWORD);
}

async function getSigningKey(): Promise<CryptoKey> {
  const secret = process.env.APP_PASSWORD ?? "";
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array {
  if (!/^[0-9a-f]*$/i.test(hex) || hex.length % 2 !== 0) return new Uint8Array(0);
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export async function createSessionToken(): Promise<string> {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const key = await getSigningKey();
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(expiresAt)));
  return `${expiresAt}.${toHex(signature)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [expiresAtStr, signatureHex] = token.split(".");
  if (!expiresAtStr || !signatureHex) return false;

  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;

  try {
    const key = await getSigningKey();
    return await crypto.subtle.verify(
      "HMAC",
      key,
      fromHex(signatureHex) as BufferSource,
      new TextEncoder().encode(expiresAtStr)
    );
  } catch {
    return false;
  }
}
