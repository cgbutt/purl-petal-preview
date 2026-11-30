import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  ADMIN_COOKIE_NAME,
  signAdminSessionToken,
  verifyAdminSessionToken,
} from "@/lib/session-token";

const MAX_LOGIN_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export function isAdminAuthConfigured(): boolean {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  const hasPassword = Boolean(process.env.ADMIN_PASSWORD?.trim() || process.env.ADMIN_PASSWORD_HASH?.trim());
  return Boolean(secret && secret.length >= 16 && hasPassword);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyHashedPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expectedBuf = Buffer.from(keyHex, "hex");
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function constantTimeCompare(a: string, b: string): boolean {
  const aHash = crypto.createHash("sha256").update(a).digest();
  const bHash = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

export async function checkAdminPassword(password: string): Promise<boolean> {
  if (!password || typeof password !== "string") return false;
  if (!isAdminAuthConfigured()) return false;

  const configuredHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (configuredHash && verifyHashedPassword(password, configuredHash)) {
    return true;
  }

  const configuredPlain = process.env.ADMIN_PASSWORD?.trim();
  if (configuredPlain && constantTimeCompare(password, configuredPlain)) {
    return true;
  }

  return false;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function checkLoginRateLimit(
  identifier: string
): Promise<{ allowed: boolean; retryAfterSeconds?: number; remainingAttempts?: number }> {
  const now = new Date();
  const key = `admin_login:${identifier}`;
  const record = await prisma.loginRateLimit.findUnique({ where: { key } });

  if (!record) {
    return { allowed: true, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }

  if (record.lockedUntil && record.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil.getTime() - now.getTime()) / 1000);
    return { allowed: false, retryAfterSeconds };
  }

  if (now.getTime() - record.windowStart.getTime() > WINDOW_MS) {
    await prisma.loginRateLimit.delete({ where: { key } }).catch(() => {});
    return { allowed: true, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }

  if (record.attempts >= MAX_LOGIN_ATTEMPTS) {
    const lockedUntil = new Date(now.getTime() + LOCK_DURATION_MS);
    await prisma.loginRateLimit.update({
      where: { key },
      data: { lockedUntil },
    });
    return { allowed: false, retryAfterSeconds: Math.ceil(LOCK_DURATION_MS / 1000) };
  }

  return { allowed: true, remainingAttempts: Math.max(0, MAX_LOGIN_ATTEMPTS - record.attempts) };
}

export async function recordFailedLoginAttempt(identifier: string): Promise<void> {
  const now = new Date();
  const key = `admin_login:${identifier}`;
  const existing = await prisma.loginRateLimit.findUnique({ where: { key } });

  if (!existing || now.getTime() - existing.windowStart.getTime() > WINDOW_MS) {
    await prisma.loginRateLimit.upsert({
      where: { key },
      update: { attempts: 1, windowStart: now, lockedUntil: null },
      create: { key, attempts: 1, windowStart: now },
    });
    return;
  }

  const nextAttempts = existing.attempts + 1;
  const lockedUntil = nextAttempts >= MAX_LOGIN_ATTEMPTS ? new Date(now.getTime() + LOCK_DURATION_MS) : null;
  await prisma.loginRateLimit.update({
    where: { key },
    data: { attempts: nextAttempts, lockedUntil },
  });
}

export async function clearLoginRateLimit(identifier: string): Promise<void> {
  const key = `admin_login:${identifier}`;
  await prisma.loginRateLimit.delete({ where: { key } }).catch(() => {});
}

export function verifySameOriginMutation(req?: NextRequest): boolean {
  if (!req) return true;
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const origin = req.headers.get("origin");
  if (!origin) return true; // Non-CORS / test requests without Origin

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = (
      req.headers.get("x-forwarded-host") ||
      req.headers.get("host") ||
      req.nextUrl.host
    )
      .split(",")[0]
      .trim()
      .toLowerCase();
    const appHost = process.env.NEXT_PUBLIC_APP_URL
      ? new URL(process.env.NEXT_PUBLIC_APP_URL).host.toLowerCase()
      : null;

    return originHost === requestHost || (appHost !== null && originHost === appHost);
  } catch {
    return false;
  }
}

export async function setAdminSessionCookie(req?: NextRequest) {
  const token = await signAdminSessionToken(60 * 60 * 24);
  const cookieStore = await cookies();
  const isHttps =
    req?.headers.get("x-forwarded-proto") === "https" ||
    req?.nextUrl.protocol === "https:" ||
    (process.env.NODE_ENV === "production" && !req);

  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24, // 24 hours
  });
}

export async function clearAdminSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

export async function isAuthenticatedAdmin(req?: NextRequest): Promise<boolean> {
  if (!isAdminAuthConfigured()) return false;

  if (req) {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const payload = await verifyAdminSessionToken(token);
    return Boolean(payload);
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const payload = await verifyAdminSessionToken(token);
  return Boolean(payload);
}

export async function requireAdminApi(req?: NextRequest): Promise<NextResponse | null> {
  if (req && !verifySameOriginMutation(req)) {
    return NextResponse.json(
      { success: false, error: "Cross-site state-changing request rejected (CSRF guard)." },
      { status: 403 }
    );
  }

  const authed = await isAuthenticatedAdmin(req);
  if (!authed) {
    return NextResponse.json(
      { success: false, error: "Unauthorized. Please sign in to the admin console." },
      { status: 401 }
    );
  }
  return null;
}
