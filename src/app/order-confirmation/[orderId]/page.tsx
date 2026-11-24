import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/utils";
import { CheckCircle2, Package, ArrowRight, Truck, Mail, Gift } from "lucide-react";
import { OrderConfetti } from "@/components/order/OrderConfetti";

export const revalidate = 0;

interface OrderConfirmationPageProps {
  params: Promise<{ orderId: string }>;
}

export default async function OrderConfirmationPage({ params }: OrderConfirmationPageProps) {
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      shippingAddress: true,
      payments: true,
      shipments: true,
    },
  });

  if (!order) {
    notFound();
  }

  const shipment = order.shipments[0];
  const payment = order.payments[0];

  return (
    <div className="min-h-screen bg-cream py-16">
      {/* Client Confetti Component */}
      <OrderConfetti />

      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Success Card */}
        <div className="bg-white rounded-2xl border border-brand-border p-8 sm:p-12 shadow-sm text-center space-y-4">
          <div className="w-16 h-16 bg-green-50 text-green-700 rounded-full flex items-center justify-center mx-auto border border-green-200">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <span className="text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium block">
            Thank you for ordering with purl &amp; petal
          </span>

          <h1 className="font-serif text-3xl sm:text-4xl text-charcoal">
            Your piece is being prepared
          </h1>

          <p className="text-xs sm:text-sm text-charcoal-muted max-w-md mx-auto font-sans font-light leading-relaxed">
            We have confirmed your order <strong className="text-charcoal font-semibold">#{order.orderNumber}</strong>. A confirmation dispatch has been sent to <strong>{order.customerEmail}</strong>.
          </p>

          {/* Quick Tracking Action */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/track?token=${order.trackingToken}`}
              className="px-6 py-3 bg-charcoal hover:bg-brand-red text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-md transition-colors flex items-center space-x-2"
            >
              <Truck className="w-4 h-4" />
              <span>Track Your Package</span>
            </Link>
            <Link
              href="/shop"
              className="px-6 py-3 border border-brand-border hover:border-charcoal text-charcoal text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-md transition-colors"
            >
              Continue Browsing
            </Link>
          </div>
        </div>

        {/* Order Details Breakdown Card */}
        <div className="mt-8 bg-white rounded-xl border border-brand-border p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-brand-border pb-4">
            <h2 className="font-serif text-xl text-charcoal">Order Summary</h2>
            <span className="font-mono text-xs text-charcoal-muted">#{order.orderNumber}</span>
          </div>

          {/* Items */}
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
                    </p>
                  </div>
                </div>
                <span className="font-sans text-sm font-semibold text-charcoal">
                  {formatINR(item.totalPaise)}
                </span>
              </div>
            ))}
          </div>

          {/* Pricing Totals */}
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
              <span>Amount Paid (Test Mode)</span>
              <span className="text-base text-brand-red">{formatINR(order.totalPaise)}</span>
            </div>
          </div>

          {/* Shipping Address & Gift Note */}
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
              <p className="text-charcoal-muted mt-1">Phone: +91 {order.shippingAddress?.phone}</p>
            </div>

            <div>
              <h4 className="uppercase tracking-wider font-semibold text-charcoal mb-2">
                Payment &amp; Logistics
              </h4>
              <p className="text-charcoal">
                Method: <strong className="font-medium">{payment?.method || "UPI"}</strong>
              </p>
              <p className="text-charcoal-muted mt-0.5">
                Status: <span className="text-green-700 font-medium">{order.paymentStatus}</span> (Simulation)
              </p>
              {shipment && (
                <p className="text-charcoal-muted mt-1">
                  Carrier: {shipment.carrier} <br />
                  Tracking: <span className="font-mono font-medium">{shipment.trackingNumber}</span>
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

