import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminApi } from "@/lib/admin-auth";
import { getRazorpayPublicConfig } from "@/lib/providers/payment";
import { getShippingMode, isShiprocketConfigured } from "@/lib/providers/shipping";
import {
  getActiveEmailProviderName,
  getConfiguredSellerEmail,
} from "@/lib/providers/email/email-service";

export async function GET(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  const [settings, sellerEmail] = await Promise.all([
    prisma.storeSetting.findMany(),
    getConfiguredSellerEmail(),
  ]);

  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const rzp = getRazorpayPublicConfig();

  return NextResponse.json({
    success: true,
    settings: {
      sellerNotificationEmail: sellerEmail || "",
      standardShippingFeePaise: Number(map.standard_shipping_fee_paise || 7900),
      freeShippingThresholdPaise: Number(map.free_shipping_threshold_paise || 99900),
    },
    integrations: {
      paymentMode: rzp.mode,
      paymentsEnabled: rzp.enabled,
      razorpayWebhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET?.trim()),
      shippingMode: getShippingMode(),
      shiprocketConfigured: isShiprocketConfigured(),
      emailProvider: getActiveEmailProviderName(),
      databaseProvider: process.env.DATABASE_URL?.startsWith("postgres") ? "postgresql" : "sqlite",
    },
    envPresence: {
      DATABASE_URL: Boolean(process.env.DATABASE_URL?.trim()),
      ADMIN_PASSWORD_OR_HASH: Boolean(
        process.env.ADMIN_PASSWORD?.trim() || process.env.ADMIN_PASSWORD_HASH?.trim()
      ),
      ADMIN_SESSION_SECRET: Boolean(process.env.ADMIN_SESSION_SECRET?.trim()),
      RAZORPAY_KEY_ID: Boolean(process.env.RAZORPAY_KEY_ID?.trim()),
      RAZORPAY_KEY_SECRET: Boolean(process.env.RAZORPAY_KEY_SECRET?.trim()),
      RAZORPAY_WEBHOOK_SECRET: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET?.trim()),
      NEXT_PUBLIC_APP_URL: Boolean(process.env.NEXT_PUBLIC_APP_URL?.trim()),
      SHIPPING_PROVIDER: Boolean(process.env.SHIPPING_PROVIDER?.trim()),
      SELLER_NOTIFICATION_EMAIL: Boolean(
        process.env.SELLER_NOTIFICATION_EMAIL?.trim() || sellerEmail
      ),
      EMAIL_TRANSPORT: getActiveEmailProviderName() !== "unconfigured",
    },
  });
}

const patchSettingsSchema = z.object({
  sellerNotificationEmail: z.string().trim().email("Valid seller email required").or(z.literal("")),
  standardShippingFeePaise: z.number().int().min(0).max(100000).optional(),
  freeShippingThresholdPaise: z.number().int().min(0).max(1000000).optional(),
});

export async function PATCH(req: NextRequest) {
  const unauth = await requireAdminApi(req);
  if (unauth) return unauth;

  try {
    const raw = await req.json();
    const parsed = patchSettingsSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid store settings input." },
        { status: 400 }
      );
    }

    const {
      sellerNotificationEmail,
      standardShippingFeePaise,
      freeShippingThresholdPaise,
    } = parsed.data;

    await prisma.storeSetting.upsert({
      where: { key: "seller_notification_email" },
      update: { value: sellerNotificationEmail },
      create: {
        key: "seller_notification_email",
        value: sellerNotificationEmail,
        description: "Seller email address for new paid order alerts",
      },
    });

    if (standardShippingFeePaise !== undefined) {
      await prisma.storeSetting.upsert({
        where: { key: "standard_shipping_fee_paise" },
        update: { value: String(standardShippingFeePaise) },
        create: {
          key: "standard_shipping_fee_paise",
          value: String(standardShippingFeePaise),
          description: "Standard domestic shipping fee in paise",
        },
      });
    }

    if (freeShippingThresholdPaise !== undefined) {
      await prisma.storeSetting.upsert({
        where: { key: "free_shipping_threshold_paise" },
        update: { value: String(freeShippingThresholdPaise) },
        create: {
          key: "free_shipping_threshold_paise",
          value: String(freeShippingThresholdPaise),
          description: "Complimentary shipping threshold in paise",
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
