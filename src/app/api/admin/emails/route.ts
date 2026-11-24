import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const emails = await prisma.localEmail.findMany({
      orderBy: { sentAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ success: true, count: emails.length, emails });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

