import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (body) {
      const report = body["csp-report"] || (Array.isArray(body) ? body[0]?.body : body);
      console.warn("[CSP-Report-Only]", {
        blockedUri: report?.["blocked-uri"] || report?.blockedURL,
        violatedDirective: report?.["violated-directive"] || report?.effectiveDirective,
        documentUri: report?.["document-uri"] || report?.documentURL,
      });
    }
  } catch {
    // Ignore malformed CSP reports gracefully
  }
  return new NextResponse(null, { status: 204 });
}
