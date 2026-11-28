import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/utils";

export type EmailTemplateType =
  | "PAYMENT_CONFIRMATION"
  | "SELLER_NEW_ORDER"
  | "SHIPPING_CONFIRMATION"
  | "DELIVERY_CONFIRMATION"
  | "CANCELLATION"
  | "REFUND_CONFIRMATION";

export interface EmailData {
  recipient: string;
  recipientRole?: "CUSTOMER" | "SELLER";
  recipientName?: string;
  orderNumber: string;
  orderId?: string;
  trackingToken?: string;
  subtotalPaise?: number;
  discountPaise?: number;
  shippingFeePaise?: number;
  totalPaise: number;
  paymentRef?: string;
  estimatedProductionDays?: number;
  estimatedTransitDays?: number;
  giftMessage?: string | null;
  shippingCityState?: string;
  items?: {
    title: string;
    variantName?: string | null;
    quantity: number;
    pricePaise: number;
    isMadeToOrder?: boolean;
    productionDays?: number;
  }[];
  trackingNumber?: string;
  carrier?: string;
  trackingUrl?: string | null;
  refundAmountPaise?: number;
  refundReason?: string;
  refundStatus?: string;
  providerRefundId?: string;
  cancellationReason?: string;
  stockWarning?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export async function getConfiguredSellerEmail(): Promise<string | null> {
  const setting = await prisma.storeSetting.findUnique({
    where: { key: "seller_notification_email" },
  });
  const fromDb = setting?.value?.trim();
  const fromEnv = process.env.SELLER_NOTIFICATION_EMAIL?.trim();
  const resolved = fromDb || fromEnv || "";
  return resolved && resolved.includes("@") ? resolved : null;
}

export function getActiveEmailProviderName(): "resend" | "smtp" | "unconfigured" {
  if (process.env.RESEND_API_KEY?.trim()) return "resend";
  if (
    process.env.SMTP_HOST?.trim() &&
    process.env.SMTP_USER?.trim() &&
    process.env.SMTP_PASS?.trim()
  ) {
    return "smtp";
  }
  return "unconfigured";
}

function renderEmailTemplate(template: EmailTemplateType, data: EmailData): { subject: string; html: string } {
  const appUrl = getAppUrl();
  const trackLink = data.trackingToken
    ? `${appUrl}/track?token=${encodeURIComponent(data.trackingToken)}`
    : `${appUrl}/track`;
  const adminOrderLink = data.orderId
    ? `${appUrl}/admin/orders?highlight=${encodeURIComponent(data.orderId)}`
    : `${appUrl}/admin/orders`;

  const header = `
    <div style="font-family: 'Cormorant Garamond', Georgia, serif; text-align: center; padding: 28px 0; border-bottom: 1px solid #E7E5E0; background: #FCFBF9;">
      <h1 style="color: #8B1E36; font-size: 28px; margin: 0; font-weight: 500; letter-spacing: -0.3px;">Purl &amp; Petal</h1>
      <p style="color: #6E6B65; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; margin-top: 6px; font-family: -apple-system, sans-serif;">Handcrafted Crochet Atelier &bull; India</p>
    </div>
  `;

  const footer = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; padding: 24px; border-top: 1px solid #E7E5E0; color: #96928B; font-size: 11px; background: #FCFBF9;">
      <p style="margin: 0 0 4px 0;">Questions? Reply to this email or visit <a href="${trackLink}" style="color: #8B1E36;">your order tracker</a>.</p>
      <p style="margin: 0; font-style: italic;">Made Slowly. Loved Forever. — Purl &amp; Petal</p>
    </div>
  `;

  const itemsHtml =
    data.items
      ?.map(
        (i) => `
      <div style="display: flex; justify-content: space-between; font-size: 13px; padding: 8px 0; border-bottom: 1px dashed #E7E5E0;">
        <div>
          <strong>${escapeHtml(i.title)}</strong>
          ${i.variantName ? `<span style="color:#6E6B65;"> (${escapeHtml(i.variantName)})</span>` : ""}
          &times; ${i.quantity}
          ${
            i.isMadeToOrder
              ? `<br/><span style="font-size: 11px; color: #8B1E36;">Made to Order (${i.productionDays || 3} business days crafting)</span>`
              : `<br/><span style="font-size: 11px; color: #1e5e2e;">Ready to Ship</span>`
          }
        </div>
        <div style="font-weight: 600;">${formatINR(i.pricePaise * i.quantity)}</div>
      </div>`
      )
      .join("") || "";

  if (template === "PAYMENT_CONFIRMATION") {
    const prodNote =
      data.estimatedProductionDays && data.estimatedProductionDays > 0
        ? `Includes handcrafted piece(s) requiring ~${data.estimatedProductionDays} business days of studio crafting before courier transit (${data.estimatedTransitDays || 4} business days).`
        : `Ready-to-ship piece(s) dispatch within 1–2 business days, with ~${data.estimatedTransitDays || 4} business days courier transit.`;

    return {
      subject: `Order Confirmed #${data.orderNumber} — Purl & Petal`,
      html: `
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
          ${header}
          <div style="padding: 32px 28px; color: #252421;">
            <h2 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 24px; font-weight: normal; margin-top: 0; color: #8B1E36;">Thank you for your order</h2>
            <p style="font-size: 13px; line-height: 1.6; color: #6E6B65;">
              Dear ${escapeHtml(data.recipientName || "Patron")},<br/>
              We have verified your payment of <strong>${formatINR(data.totalPaise)}</strong> for order <strong>#${escapeHtml(data.orderNumber)}</strong>.
            </p>
            <div style="background: #F4FBF5; border: 1px solid #C3E6CB; padding: 12px 14px; border-radius: 6px; font-size: 12px; color: #155724; margin: 16px 0;">
              <strong>Payment Verified</strong>${data.paymentRef ? ` &bull; Ref: <code>${escapeHtml(data.paymentRef)}</code>` : ""}<br/>
              ${escapeHtml(prodNote)}
            </div>
            <div style="margin: 20px 0; border: 1px solid #F0EFED; border-radius: 6px; padding: 16px; background: #FAF9F6;">
              <h3 style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; margin: 0 0 10px 0; color: #252421;">Order Breakdown</h3>
              ${itemsHtml}
              <div style="margin-top: 12px; font-size: 13px; color: #6E6B65;">
                <div style="display: flex; justify-content: space-between; padding: 2px 0;">
                  <span>Subtotal:</span><span>${formatINR(data.subtotalPaise ?? data.totalPaise)}</span>
                </div>
                ${
                  data.discountPaise
                    ? `<div style="display: flex; justify-content: space-between; padding: 2px 0; color: #8B1E36;"><span>Discount:</span><span>-${formatINR(data.discountPaise)}</span></div>`
                    : ""
                }
                <div style="display: flex; justify-content: space-between; padding: 2px 0;">
                  <span>Shipping:</span><span>${data.shippingFeePaise ? formatINR(data.shippingFeePaise) : "Complimentary"}</span>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 8px 0 0 0; font-size: 15px; font-weight: bold; color: #252421; border-top: 1px solid #E7E5E0; margin-top: 6px;">
                  <span>Total Paid:</span><span style="color: #8B1E36;">${formatINR(data.totalPaise)}</span>
                </div>
              </div>
            </div>
            ${
              data.giftMessage
                ? `<div style="padding: 12px; background: #FCFBF9; border-left: 3px solid #8B1E36; font-size: 12px; margin-bottom: 18px;"><strong>Gift Note:</strong> &ldquo;${escapeHtml(data.giftMessage)}&rdquo;</div>`
                : ""
            }
            <div style="text-align: center; margin-top: 24px;">
              <a href="${trackLink}" style="display: inline-block; background: #252421; color: #FCFBF9; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-size: 12px; letter-spacing: 1.2px; text-transform: uppercase;">Track Your Order</a>
            </div>
          </div>
          ${footer}
        </div>
      `,
    };
  }

  if (template === "SELLER_NEW_ORDER") {
    return {
      subject: `[Action Required] New Paid Order #${data.orderNumber} (${formatINR(data.totalPaise)}) — Purl & Petal`,
      html: `
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, sans-serif;">
          ${header}
          <div style="padding: 28px; color: #252421;">
            <h2 style="font-size: 20px; margin-top: 0; color: #8B1E36;">New Paid Order Ready for Fulfilment</h2>
            ${
              data.stockWarning
                ? `<div style="background: #FFF3CD; border: 1px solid #FFE69C; color: #664D03; padding: 12px; border-radius: 6px; font-size: 12px; margin-bottom: 14px;"><strong>Attention:</strong> ${escapeHtml(data.stockWarning)}</div>`
                : ""
            }
            <p style="font-size: 13px; color: #252421;">
              <strong>Order #:</strong> ${escapeHtml(data.orderNumber)}<br/>
              <strong>Customer:</strong> ${escapeHtml(data.recipientName || "Guest")} ${data.shippingCityState ? `(${escapeHtml(data.shippingCityState)})` : ""}<br/>
              <strong>Amount Captured:</strong> ${formatINR(data.totalPaise)}<br/>
              ${data.paymentRef ? `<strong>Razorpay Payment ID:</strong> <code>${escapeHtml(data.paymentRef)}</code>` : ""}
            </p>
            <div style="margin: 16px 0; border: 1px solid #E7E5E0; border-radius: 6px; padding: 14px; background: #FAF9F6;">
              <strong style="font-size: 12px; text-transform: uppercase;">Items to Fulfil</strong>
              ${itemsHtml}
            </div>
            <div style="padding: 12px; background: #FCFBF9; border: 1px solid #E7E5E0; border-radius: 6px; font-size: 12px; margin-bottom: 20px;">
              <strong>Gift Note:</strong> ${data.giftMessage ? `&ldquo;${escapeHtml(data.giftMessage)}&rdquo;` : "<em>None</em>"}
            </div>
            <div style="text-align: center;">
              <a href="${adminOrderLink}" style="display: inline-block; background: #8B1E36; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-size: 12px; letter-spacing: 1px; text-transform: uppercase;">Open Protected Admin Order</a>
            </div>
          </div>
          ${footer}
        </div>
      `,
    };
  }

  if (template === "SHIPPING_CONFIRMATION") {
    return {
      subject: `Dispatched: Order #${data.orderNumber} is on its way — Purl & Petal`,
      html: `
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, sans-serif;">
          ${header}
          <div style="padding: 32px 28px; color: #252421;">
            <h2 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 24px; font-weight: normal; margin-top: 0; color: #8B1E36;">Your parcel has been dispatched</h2>
            <p style="font-size: 13px; line-height: 1.6; color: #6E6B65;">
              Dear ${escapeHtml(data.recipientName || "Patron")},<br/>
              Order <strong>#${escapeHtml(data.orderNumber)}</strong> has been packed with archival tissue and handed over to <strong>${escapeHtml(data.carrier || "our courier partner")}</strong>.
            </p>
            <div style="background: #FAF9F6; border: 1px solid #E7E5E0; padding: 16px; border-radius: 6px; margin: 20px 0;">
              <p style="margin: 0; font-size: 12px; color: #6E6B65;">Courier &amp; AWB / Tracking Number:</p>
              <p style="margin: 4px 0 0 0; font-size: 15px; font-weight: bold; color: #252421; font-family: monospace;">
                ${escapeHtml(data.carrier || "")} &bull; ${escapeHtml(data.trackingNumber || "")}
              </p>
              ${
                data.trackingUrl
                  ? `<p style="margin: 10px 0 0 0;"><a href="${escapeHtml(data.trackingUrl)}" style="color: #8B1E36; font-size: 12px;">Track directly on courier website &rarr;</a></p>`
                  : ""
              }
            </div>
            <div style="text-align: center; margin-top: 20px;">
              <a href="${trackLink}" style="display: inline-block; background: #252421; color: #FCFBF9; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-size: 12px; letter-spacing: 1px; text-transform: uppercase;">View Order Status</a>
            </div>
          </div>
          ${footer}
        </div>
      `,
    };
  }

  if (template === "REFUND_CONFIRMATION") {
    const isPending = data.refundStatus === "PENDING";
    return {
      subject: `Refund ${isPending ? "Initiated" : "Processed"} for Order #${data.orderNumber} — Purl & Petal`,
      html: `
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, sans-serif;">
          ${header}
          <div style="padding: 32px 28px; color: #252421;">
            <h2 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 24px; font-weight: normal; margin-top: 0; color: #8B1E36;">Refund ${isPending ? "Initiated" : "Processed"}</h2>
            <p style="font-size: 13px; line-height: 1.6; color: #6E6B65;">
              A refund of <strong>${formatINR(data.refundAmountPaise || data.totalPaise)}</strong> for Order <strong>#${escapeHtml(data.orderNumber)}</strong> has status <strong>${escapeHtml(data.refundStatus || "PROCESSED")}</strong>.
            </p>
            ${
              data.providerRefundId
                ? `<p style="font-size: 12px; color: #6E6B65;">Provider Refund Reference: <code>${escapeHtml(data.providerRefundId)}</code></p>`
                : ""
            }
            <p style="font-size: 12px; color: #6E6B65;">
              Reason: <em>${escapeHtml(data.refundReason || "Customer request")}</em><br/>
              Depending on your bank or UPI provider, funds typically settle within 5–7 business days.
            </p>
          </div>
          ${footer}
        </div>
      `,
    };
  }

  if (template === "CANCELLATION") {
    return {
      subject: `Order Cancelled #${data.orderNumber} — Purl & Petal`,
      html: `
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, sans-serif;">
          ${header}
          <div style="padding: 32px 28px; color: #252421;">
            <h2 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 24px; font-weight: normal; margin-top: 0; color: #8B1E36;">Order Cancelled</h2>
            <p style="font-size: 13px; line-height: 1.6; color: #6E6B65;">
              Dear ${escapeHtml(data.recipientName || "Patron")},<br/>
              Order <strong>#${escapeHtml(data.orderNumber)}</strong> has been cancelled.
            </p>
            ${
              data.cancellationReason
                ? `<p style="font-size: 12px; color: #6E6B65;">Reason: <em>${escapeHtml(data.cancellationReason)}</em></p>`
                : ""
            }
          </div>
          ${footer}
        </div>
      `,
    };
  }

  return {
    subject: `Order Delivered #${data.orderNumber} — Purl & Petal`,
    html: `
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, sans-serif;">
        ${header}
        <div style="padding: 32px 28px; color: #252421;">
          <h2 style="font-family: 'Cormorant Garamond', Georgia, serif; font-size: 24px; font-weight: normal; margin-top: 0; color: #1e5e2e;">Your parcel has been delivered</h2>
          <p style="font-size: 13px; line-height: 1.6; color: #6E6B65;">
            Dear ${escapeHtml(data.recipientName || "Patron")},<br/>
            Order <strong>#${escapeHtml(data.orderNumber)}</strong> has been marked delivered. We hope our handcrafted piece brings lasting warmth.
          </p>
        </div>
        ${footer}
      </div>
    `,
  };
}

async function deliverViaConfiguredTransport(params: {
  recipient: string;
  subject: string;
  html: string;
}): Promise<{ provider: string; messageId: string }> {
  const from = process.env.EMAIL_FROM?.trim() || "Purl & Petal <onboarding@resend.dev>";

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.recipient],
        subject: params.subject,
        html: params.html,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.message || `Resend API error (${res.status})`);
    }
    return { provider: "resend", messageId: json.id || "resend_ok" };
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(process.env.SMTP_PORT || "587");
    const secure = process.env.SMTP_SECURE === "true" || port === 465;
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure,
      auth: { user: smtpUser, pass: smtpPass },
    });
    const info = await transporter.sendMail({
      from,
      to: params.recipient,
      subject: params.subject,
      html: params.html,
    });
    return { provider: "smtp", messageId: info.messageId || "smtp_ok" };
  }

  throw new Error(
    "No real email transport configured (set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS)."
  );
}

/**
 * Attempts real delivery of an already-logged Email record, recording attempts & error details.
 * Never throws so paid orders are never aborted by email outages.
 */
export async function attemptEmailDelivery(emailId: string): Promise<{
  emailId: string;
  status: string;
  provider: string;
  attempts: number;
  lastError: string | null;
  providerMessageId: string | null;
}> {
  const record = await prisma.localEmail.findUnique({ where: { id: emailId } });
  if (!record) throw new Error("Email log record not found.");

  const providerName = getActiveEmailProviderName();
  const nextAttempt = record.attempts + 1;

  try {
    const result = await deliverViaConfiguredTransport({
      recipient: record.recipient,
      subject: record.subject,
      html: record.htmlContent,
    });

    const updated = await prisma.localEmail.update({
      where: { id: emailId },
      data: {
        status: "SENT",
        provider: result.provider,
        providerMessageId: result.messageId,
        attempts: nextAttempt,
        lastError: null,
        nextRetryAt: null,
        sentAt: new Date(),
      },
    });

    return {
      emailId: updated.id,
      status: updated.status,
      provider: updated.provider,
      attempts: updated.attempts,
      lastError: null,
      providerMessageId: updated.providerMessageId,
    };
  } catch (err: any) {
    const errMsg = err?.message || "Email delivery failed";
    const retryDelayMs = Math.min(30 * 60 * 1000, Math.pow(2, nextAttempt) * 60_000);
    const updated = await prisma.localEmail.update({
      where: { id: emailId },
      data: {
        status: "FAILED",
        provider: providerName,
        attempts: nextAttempt,
        lastError: errMsg,
        nextRetryAt: nextAttempt < record.maxAttempts ? new Date(Date.now() + retryDelayMs) : null,
      },
    });

    return {
      emailId: updated.id,
      status: updated.status,
      provider: updated.provider,
      attempts: updated.attempts,
      lastError: updated.lastError,
      providerMessageId: null,
    };
  }
}

/**
 * Queues an email in DB and immediately attempts delivery (with 1 quick transient retry).
 * Completely non-throwing so an email outage never loses a paid order.
 */
export async function sendTransactionalEmail(
  template: EmailTemplateType,
  data: EmailData
) {
  try {
    const { subject, html } = renderEmailTemplate(template, data);
    const record = await prisma.localEmail.create({
      data: {
        recipient: data.recipient,
        recipientRole: data.recipientRole || (template === "SELLER_NEW_ORDER" ? "SELLER" : "CUSTOMER"),
        subject,
        template,
        htmlContent: html,
        orderId: data.orderId || null,
        status: "PENDING",
        provider: getActiveEmailProviderName(),
      },
    });

    let res = await attemptEmailDelivery(record.id);
    // One immediate retry ONLY if provider IS configured and a transient transport error occurred
    if (res.status === "FAILED" && getActiveEmailProviderName() !== "unconfigured") {
      res = await attemptEmailDelivery(record.id);
    }

    return res;
  } catch (err) {
    console.error("Failed to record/send transactional email:", err);
    return null;
  }
}

export async function retryDueFailedEmails(limit = 10) {
  const due = await prisma.localEmail.findMany({
    where: {
      status: "FAILED",
      attempts: { lt: 3 },
      OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: new Date() } }],
    },
    take: limit,
    orderBy: { updatedAt: "asc" },
  });

  const results = [];
  for (const item of due) {
    results.push(await attemptEmailDelivery(item.id));
  }
  return results;
}
