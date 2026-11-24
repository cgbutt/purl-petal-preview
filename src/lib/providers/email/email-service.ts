import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/utils";

export interface EmailData {
  recipient: string;
  recipientName?: string;
  orderNumber: string;
  orderId?: string;
  subtotalPaise?: number;
  discountPaise?: number;
  shippingFeePaise?: number;
  totalPaise: number;
  items?: { title: string; variantName?: string | null; quantity: number; pricePaise: number }[];
  trackingNumber?: string;
  carrier?: string;
  status?: string;
  refundAmountPaise?: number;
  refundReason?: string;
}

export async function sendLocalEmail(
  template:
    | "ORDER_CONFIRMATION"
    | "PAYMENT_CONFIRMATION"
    | "SHIPPING_CONFIRMATION"
    | "DELIVERY_CONFIRMATION"
    | "CANCELLATION"
    | "REFUND_CONFIRMATION",
  data: EmailData
) {
  let subject = "";
  let html = "";

  const header = `
    <div style="font-family: 'Playfair Display', Georgia, serif; text-align: center; padding: 28px 0; border-bottom: 1px solid #E7E5E0; background: #FCFBF9;">
      <h1 style="color: #252421; font-size: 26px; margin: 0; font-weight: normal; letter-spacing: -0.5px; text-transform: lowercase;">purl &amp; petal</h1>
      <p style="color: #6E6B65; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; margin-top: 6px; font-family: -apple-system, sans-serif;">Handcrafted Crochet Atelier &bull; India</p>
    </div>
  `;

  const footer = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; padding: 24px; border-top: 1px solid #E7E5E0; color: #96928B; font-size: 11px; background: #FCFBF9;">
      <p style="margin: 0 0 4px 0;">This is a test notification generated in your local purl &amp; petal development environment.</p>
      <p style="margin: 0; font-style: italic;">Thank you for celebrating slow, conscious handmade craft.</p>
    </div>
  `;

  if (template === "ORDER_CONFIRMATION") {
    subject = `Order Confirmed #${data.orderNumber} — purl & petal`;
    html = `
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        ${header}
        <div style="padding: 32px 28px; color: #252421;">
          <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 22px; font-weight: normal; margin-top: 0; color: #B51F2A;">Your bespoke creation has been received</h2>
          <p style="font-size: 13px; line-height: 1.6; color: #6E6B65;">
            Dear ${data.recipientName || "Cherished Patron"},<br/>
            Thank you for ordering with purl &amp; petal. Our artisans have received order <strong>#${data.orderNumber}</strong> and will soon begin assembling your handcrafted pieces.
          </p>

          <div style="margin: 24px 0; border: 1px solid #F0EFED; border-radius: 6px; padding: 16px; background: #FAF9F6;">
            <h3 style="font-size: 12px; text-transform: uppercase; letter-spacing: 1.5px; margin: 0 0 12px 0; color: #252421;">Order Breakdown</h3>
            ${
              data.items
                ?.map(
                  (i) => `
              <div style="display: flex; justify-content: space-between; font-size: 13px; padding: 6px 0; border-bottom: 1px dashed #E7E5E0;">
                <div>
                  <strong>${i.title}</strong> ${i.variantName ? `<span style="color:#6E6B65;">(${i.variantName})</span>` : ""} &times; ${i.quantity}
                </div>
                <div>${formatINR(i.pricePaise * i.quantity)}</div>
              </div>
            `
                )
                .join("") || ""
            }
            <div style="margin-top: 14px; font-size: 13px; color: #6E6B65;">
              <div style="display: flex; justify-content: space-between; padding: 2px 0;">
                <span>Subtotal:</span>
                <span>${formatINR(data.subtotalPaise || data.totalPaise)}</span>
              </div>
              ${
                data.discountPaise
                  ? `
                <div style="display: flex; justify-content: space-between; padding: 2px 0; color: #B51F2A;">
                  <span>Boutique Savings:</span>
                  <span>-${formatINR(data.discountPaise)}</span>
                </div>`
                  : ""
              }
              <div style="display: flex; justify-content: space-between; padding: 2px 0;">
                <span>Domestic Shipping:</span>
                <span>${data.shippingFeePaise ? formatINR(data.shippingFeePaise) : "Complimentary"}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding: 8px 0 0 0; font-size: 15px; font-weight: bold; color: #252421; border-top: 1px solid #E7E5E0; margin-top: 6px;">
                <span>Total Amount:</span>
                <span style="color: #B51F2A;">${formatINR(data.totalPaise)}</span>
              </div>
            </div>
          </div>

          <p style="font-size: 12px; color: #6E6B65; line-height: 1.6;">
            You can track your package progress anytime using your guest tracking link or in your browser.
          </p>
        </div>
        ${footer}
      </div>
    `;
  } else if (template === "PAYMENT_CONFIRMATION") {
    subject = `Payment Verified #${data.orderNumber} — purl & petal`;
    html = `
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, sans-serif;">
        ${header}
        <div style="padding: 32px 28px; color: #252421;">
          <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 22px; font-weight: normal; margin-top: 0; color: #1e5e2e;">Payment Received Successfully</h2>
          <p style="font-size: 13px; line-height: 1.6; color: #6E6B65;">
            We have confirmed receipt of <strong>${formatINR(data.totalPaise)}</strong> for order #${data.orderNumber}.
          </p>
          <div style="background: #F4FBF5; border: 1px solid #C3E6CB; padding: 14px; border-radius: 6px; font-size: 12px; color: #155724; margin: 18px 0;">
            Status: <strong>PAID IN FULL (TEST MODE)</strong><br/>
            Inventory has been safely reserved for handcrafting.
          </div>
        </div>
        ${footer}
      </div>
    `;
  } else if (template === "SHIPPING_CONFIRMATION") {
    subject = `Dispatched: Order #${data.orderNumber} is on its way — purl & petal`;
    html = `
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, sans-serif;">
        ${header}
        <div style="padding: 32px 28px; color: #252421;">
          <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 22px; font-weight: normal; margin-top: 0; color: #B51F2A;">Your package has embarked</h2>
          <p style="font-size: 13px; line-height: 1.6; color: #6E6B65;">
            Order #${data.orderNumber} has been packed with archival tissue and handed to ${data.carrier || "Purl Express Logistics"}.
          </p>
          <div style="background: #FAF9F6; border: 1px solid #E7E5E0; padding: 16px; border-radius: 6px; margin: 20px 0;">
            <p style="margin: 0; font-size: 12px; color: #6E6B65;">Tracking Number:</p>
            <p style="margin: 4px 0 0 0; font-size: 16px; font-weight: bold; color: #252421; font-family: monospace;">${data.trackingNumber}</p>
          </div>
        </div>
        ${footer}
      </div>
    `;
  } else if (template === "REFUND_CONFIRMATION") {
    subject = `Refund Processed for Order #${data.orderNumber} — purl & petal`;
    html = `
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, sans-serif;">
        ${header}
        <div style="padding: 32px 28px; color: #252421;">
          <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 22px; font-weight: normal; margin-top: 0; color: #B51F2A;">Refund Completed</h2>
          <p style="font-size: 13px; line-height: 1.6; color: #6E6B65;">
            A simulated refund of <strong>${formatINR(data.refundAmountPaise || data.totalPaise)}</strong> has been processed for Order #${data.orderNumber}.
          </p>
          <p style="font-size: 12px; color: #6E6B65;">
            Reason: <em>${data.refundReason || "Customer request"}</em>
          </p>
        </div>
        ${footer}
      </div>
    `;
  } else {
    subject = `Update on Order #${data.orderNumber} — purl & petal`;
    html = `
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E7E5E0; border-radius: 8px; overflow: hidden; font-family: -apple-system, sans-serif;">
        ${header}
        <div style="padding: 32px 28px; color: #252421;">
          <h2 style="font-family: 'Playfair Display', Georgia, serif; font-size: 22px; font-weight: normal; margin-top: 0; color: #252421;">Notice regarding your order #${data.orderNumber}</h2>
          <p style="font-size: 13px; line-height: 1.6; color: #6E6B65;">
            Status: <strong>${template}</strong>
          </p>
        </div>
        ${footer}
      </div>
    `;
  }

  // Persist locally in SQLite
  const localEmail = await prisma.localEmail.create({
    data: {
      recipient: data.recipient,
      subject,
      template,
      htmlContent: html,
      orderId: data.orderId,
    },
  });

  return {
    emailId: localEmail.id,
    recipient: localEmail.recipient,
    subject: localEmail.subject,
    template,
    sentAt: localEmail.sentAt,
  };
}

