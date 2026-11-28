import { NextRequest, NextResponse } from "next/server";
import { validatePincode } from "@/lib/providers/shipping";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const pin = searchParams.get("pin") || "";
    const result = await validatePincode(pin);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ valid: false, error: err.message }, { status: 500 });
  }
}
