import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/utils";
import { isRazorpayConfigured } from "@/lib/providers/payment";
import { reconcileOrderWithRazorpay } from "@/lib/order-fulfillment";
import { CheckCircle2, Truck, Clock, AlertCircle } from "lucide-react";
import { OrderConfetti } from "@/components/order/OrderConfetti";

export const revalidate = 0;

interface OrderConfirmationPageProps {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ token?: string }>;
}

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: OrderConfirmationPageProps) {
  const { orderId } = await params;
  const { token } = await searchParams;

  let order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      shippingAddress: true,
      payments: true,
      shipments: true,
    },
  });

  if (!order || !token || token !== order.trackingToken) {
    notFound();
  }

  // Reconcile once on arrival if payment hasn't been marked PAID yet (e.g., browser closed or slow webhook)
  if (order.paymentStatus !== "PAID" && isRazorpayConfigured() && order.razorpayOrderId) {
    try {
      await reconcileOrderWithRazorpay(order.id);
      const refreshed = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          items: true,
          shippingAddress: true,
          payments: true,
          shipments: true,
        },
      });
      if (!refreshed) notFound();
      order = refreshed;
    } catch (e) {
      console.warn("Confirmation reconcile check error:", e);
    }
  }

  const isPaid = order.paymentStatus === "PAID";
  const isPending = order.paymentStatus === "PENDING" || order.paymentStatus === "AUTHORIZED";
  const shipment = order.shipments[0] || null;
  const payment = order.payments.find((p) => p.status === "CAPTURED" || p.status === "SUCCESS") || order.payments[0];

  return (
    <div className="min-h-screen bg-cream py-16">
      {isPaid && <OrderConfetti />}

      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-2xl border border-brand-border p-8 sm:p-12 shadow-sm text-center space-y-4">
          {isPaid ? (
            <>
              <div className="w-16 h-16 bg-green-50 text-green-700 rounded-full flex items-center justify-center mx-auto border border-green-200">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium block">
                Thank you for ordering with Purl &amp; Petal
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">
                {shipment ? "Your parcel is ready for dispatch" : "Preparing your order"}
              </h1>
              <p className="text-xs sm:text-sm text-charcoal-muted max-w-md mx-auto font-sans font-light leading-relaxed">
                Payment verified for order <strong className="text-charcoal font-semibold">#{order.orderNumber}</strong>. A confirmation has been queued for <strong>{order.customerEmail}</strong>.
              </p>
            </>
          ) : isPending ? (
            <>
              <div className="w-16 h-16 bg-amber-50 text-amber-700 rounded-full flex items-center justify-center mx-auto border border-amber-200">
                <Clock className="w-8 h-8" />
              </div>
              <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-amber-800 font-medium block">
                Awaiting Payment Confirmation
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">
                Verifying your payment
              </h1>
              <p className="text-xs sm:text-sm text-charcoal-muted max-w-md mx-auto font-sans font-light leading-relaxed">
                Order <strong>#{order.orderNumber}</strong> is currently <strong>{order.paymentStatus}</strong>. Refresh in a few moments once your bank/UPI confirms capture.
              </p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 bg-red-50 text-brand-red rounded-full flex items-center justify-center mx-auto border border-brand-red/30">
                <AlertCircle className="w-8 h-8" />
              </div>
              <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium block">
                Payment Not Completed
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">
                Order #{order.orderNumber} ({order.paymentStatus})
              </h1>
              <p className="text-xs sm:text-sm text-charcoal-muted max-w-md mx-auto font-sans font-light leading-relaxed">
                No payment has been captured for this order. You may return to checkout to place a fresh order.
              </p>
            </>
          )}

          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            {isPaid ? (
              <Link
                href={`/track?token=${order.trackingToken}`}
                className="px-6 py-3 bg-charcoal hover:bg-brand-red text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-md transition-colors flex items-center space-x-2"
              >
                <Truck className="w-4 h-4" />
                <span>Track Your Order</span>
              </Link>
            ) : (
              <Link
                href="/checkout"
                className="px-6 py-3 bg-brand-red hover:bg-brand-red-hover text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-md transition-colors"
              >
                Return to Checkout
              </Link>
            )}
            <Link
              href="/shop"
              className="px-6 py-3 border border-brand-border hover:border-charcoal text-charcoal text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-md transition-colors"
            >
              Continue Browsing
            </Link>
          </div>
        </div>

        {/* Breakdown */}
        <div className="mt-8 bg-white rounded-xl border border-brand-border p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-brand-border pb-4">
            <h2 className="font-serif text-xl text-charcoal">Order Summary</h2>
            <span className="font-mono text-xs text-charcoal-muted">#{order.orderNumber}</span>
          </div>

          <div className="divide-y divide-brand-border-subtle">
            {order.items.map((item) => (
              <div key={item.id} className="py-4 flex items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <div className="relative w-16 h-16 rounded-md bg-brand-neutral overflow-hidden shrink-0 border border-brand-border">
                    <Image src={item.image} alt={item.title} fill sizes="64px" className="object-cover" />
                  </div>
                  <div>
                    <h3 className="font-serif text-base text-charcoal">{item.title}</h3>
                    {item.variantName && (
                      <p className="text-xs text-charcoal-muted mt-0.5">{item.variantName}</p>
                    )}
                    <p className="text-xs text-charcoal-light">
                      Qty: {item.quantity} &times; {formatINR(item.pricePaise)}
                      {item.isMadeToOrder
                        ? ` • Made to Order (${item.productionDays || 3}d craft)`
                        : " • Ready to Ship"}
                    </p>
                  </div>
                </div>
                <span className="font-sans text-sm font-semibold text-charcoal">
                  {formatINR(item.totalPaise)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-brand-border pt-4 space-y-2 text-xs font-sans text-charcoal-muted">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="text-charcoal font-medium">{formatINR(order.subtotalPaise)}</span>
            </div>
            {order.discountPaise > 0 && (
              <div className="flex justify-between text-brand-red font-medium">
                <span>Boutique Savings {order.couponCode ? `(${order.couponCode})` : ""}</span>
                <span>-{formatINR(order.discountPaise)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Domestic Shipping</span>
              <span className="text-charcoal font-medium">
                {order.shippingFeePaise === 0 ? "Complimentary" : formatINR(order.shippingFeePaise)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-semibold text-charcoal pt-3 border-t border-brand-border">
              <span>{isPaid ? "Amount Paid" : "Order Total"}</span>
              <span className="text-base text-brand-red">{formatINR(order.totalPaise)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-brand-border text-xs font-sans">
            <div>
              <h4 className="uppercase tracking-wider font-semibold text-charcoal mb-2">
                Shipping Destination
              </h4>
              <p className="text-charcoal font-medium">{order.shippingAddress?.fullName}</p>
              <p className="text-charcoal-muted mt-0.5">{order.shippingAddress?.streetAddress}</p>
              {order.shippingAddress?.landmark && (
                <p className="text-charcoal-muted">{order.shippingAddress.landmark}</p>
              )}
              <p className="text-charcoal-muted">
                {order.shippingAddress?.city}, {order.shippingAddress?.state} —{" "}
                <span className="font-mono">{order.shippingAddress?.postalCode}</span>
              </p>
            </div>

            <div>
              <h4 className="uppercase tracking-wider font-semibold text-charcoal mb-2">
                Payment &amp; Dispatch
              </h4>
              <p className="text-charcoal-muted">
                Payment: <span className="font-semibold text-charcoal">{order.paymentStatus}</span>
                {payment?.providerPaymentId ? ` (${payment.providerPaymentId})` : ""}
              </p>
              {shipment ? (
                <p className="text-charcoal-muted mt-1">
                  Courier: <strong className="text-charcoal">{shipment.carrier}</strong> <br />
                  AWB: <span className="font-mono font-medium text-charcoal">{shipment.trackingNumber}</span>
                </p>
              ) : (
                <p className="text-charcoal-muted mt-1">
                  Fulfilment: <strong className="text-charcoal">Preparing your order</strong>
                </p>
              )}
              {order.giftMessage && (
                <div className="mt-3 p-3 bg-brand-neutral/40 rounded border border-brand-border">
                  <span className="text-[10px] uppercase tracking-wider text-brand-red font-medium block">
                    Handwritten Gift Note
                  </span>
                  <p className="font-serif italic text-charcoal mt-1 text-xs">
                    &ldquo;{order.giftMessage}&rdquo;
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
