import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";
import {
  getActiveEmailProviderName,
  getConfiguredSellerEmail,
} from "@/lib/providers/email/email-service";

export async function GET(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const [emails, sellerEmail] = await Promise.all([
      prisma.localEmail.findMany({
        orderBy: { sentAt: "desc" },
        take: 100,
      }),
      getConfiguredSellerEmail(),
    ]);

    return NextResponse.json({
      success: true,
      count: emails.length,
      provider: getActiveEmailProviderName(),
      sellerEmail,
      emails,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
