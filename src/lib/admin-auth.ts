import { cookies } from "next/headers";
import { NextRequest } from "next/server";

const ADMIN_COOKIE_NAME = "purl_admin_session";
const EXPECTED_PASSWORD = process.env.ADMIN_PASSWORD || "admin_purl_petal_2026";
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || "purl_and_petal_editorial_secret_key_987654321";

export function checkAdminPassword(password: string): boolean {
  return password === EXPECTED_PASSWORD;
}

export async function setAdminSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, SESSION_SECRET, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearAdminSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

export async function isAuthenticatedAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return token === SESSION_SECRET;
}

