import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const DEV_SESSION_COOKIE = "kc_root";
const SESSION_PAYLOAD = "dev-session-v1";

function getDevSecret() {
  return process.env.DEV_SECRET ?? "";
}

export function secretsMatch(submitted: string, expected: string) {
  if (!expected) {
    return false;
  }

  const submittedDigest = createHmac("sha256", expected)
    .update(submitted)
    .digest();
  const expectedDigest = createHmac("sha256", expected)
    .update(expected)
    .digest();

  return timingSafeEqual(submittedDigest, expectedDigest);
}

export function createSessionToken(secret = getDevSecret()) {
  if (!secret) {
    return "";
  }

  return createHmac("sha256", secret).update(SESSION_PAYLOAD).digest("hex");
}

export function isValidSessionToken(token: string | undefined) {
  const secret = getDevSecret();
  if (!secret || !token) {
    return false;
  }

  const expected = createSessionToken(secret);
  const actual = Buffer.from(token);
  const expectedBuffer = Buffer.from(expected);

  if (actual.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(actual, expectedBuffer);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
  };
}

export async function hasDevSession() {
  const store = await cookies();
  return isValidSessionToken(store.get(DEV_SESSION_COOKIE)?.value);
}

export async function setDevSessionCookie() {
  const secret = getDevSecret();
  const store = await cookies();
  store.set(DEV_SESSION_COOKIE, createSessionToken(secret), sessionCookieOptions());
}

export async function clearDevSessionCookie() {
  const store = await cookies();
  store.set(DEV_SESSION_COOKIE, "", {
    ...sessionCookieOptions(),
    maxAge: 0,
  });
}
