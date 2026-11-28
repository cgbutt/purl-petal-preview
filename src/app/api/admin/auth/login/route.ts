import { NextRequest, NextResponse } from "next/server";
import { checkAdminPassword, setAdminSessionCookie, clearAdminSessionCookie } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    const { password } = await req.json();

    if (!checkAdminPassword(password)) {
      return NextResponse.json({ success: false, error: "Incorrect development admin password." }, { status: 401 });
    }

    await setAdminSessionCookie();

    return NextResponse.json({ success: true, message: "Admin authenticated." });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE() {
  await clearAdminSessionCookie();
  return NextResponse.json({ success: true });
}

