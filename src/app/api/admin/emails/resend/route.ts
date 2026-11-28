import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  attemptEmailDelivery,
  retryDueFailedEmails,
} from "@/lib/providers/email/email-service";

export async function POST(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const body = await req.json().catch(() => ({}));
    if (body?.retryAllFailed) {
      const results = await retryDueFailedEmails(20);
      return NextResponse.json({ success: true, count: results.length, results });
    }

    if (!body?.emailId || typeof body.emailId !== "string") {
      return NextResponse.json(
        { success: false, error: "emailId or retryAllFailed is required." },
        { status: 400 }
      );
    }

    const result = await attemptEmailDelivery(body.emailId);
    return NextResponse.json({ success: result.status === "SENT", result });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to resend email." },
      { status: 500 }
    );
  }
}
