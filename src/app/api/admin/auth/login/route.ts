import { NextRequest, NextResponse } from "next/server";
import {
  checkAdminPassword,
  checkLoginRateLimit,
  clearAdminSessionCookie,
  clearLoginRateLimit,
  getClientIp,
  isAdminAuthConfigured,
  recordFailedLoginAttempt,
  setAdminSessionCookie,
  verifySameOriginMutation,
} from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    if (!verifySameOriginMutation(req)) {
      return NextResponse.json(
        { success: false, error: "Cross-site login attempt rejected (CSRF guard)." },
        { status: 403 }
      );
    }
    if (!isAdminAuthConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Admin authentication is not configured. Set ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH) and ADMIN_SESSION_SECRET in environment variables.",
        },
        { status: 503 }
      );
    }

    const ip = getClientIp(req);
    const rate = await checkLoginRateLimit(ip);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many failed login attempts. Try again in ${Math.ceil(
            (rate.retryAfterSeconds || 900) / 60
          )} minute(s).`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds || 900) },
        }
      );
    }

    const body = await req.json().catch(() => ({}));
    const password = typeof body?.password === "string" ? body.password : "";

    const valid = await checkAdminPassword(password);
    if (!valid) {
      await recordFailedLoginAttempt(ip);
      return NextResponse.json(
        { success: false, error: "Invalid admin credentials." },
        { status: 401 }
      );
    }

    await clearLoginRateLimit(ip);
    await setAdminSessionCookie(req);

    return NextResponse.json({ success: true, message: "Admin authenticated." });
  } catch (err: any) {
    console.error("Admin login error:", err);
    return NextResponse.json(
      { success: false, error: "Authentication service error." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOriginMutation(req)) {
    return NextResponse.json({ success: false, error: "CSRF guard rejected request." }, { status: 403 });
  }
  await clearAdminSessionCookie();
  return NextResponse.json({ success: true });
}
