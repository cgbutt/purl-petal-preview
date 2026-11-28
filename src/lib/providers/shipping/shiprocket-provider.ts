import type { PincodeValidationResult } from "./types";

const SHIPROCKET_BASE = "https://apiv2.shiprocket.in/v1/external";

let cachedToken: { token: string; expiresAt: number } | null = null;

export function isShiprocketConfigured(): boolean {
  return Boolean(
    process.env.SHIPPING_PROVIDER?.toLowerCase() === "shiprocket" &&
      process.env.SHIPROCKET_EMAIL?.trim() &&
      process.env.SHIPROCKET_PASSWORD?.trim()
  );
}

async function getShiprocketToken(): Promise<string> {
  if (!isShiprocketConfigured()) {
    throw new Error("Shiprocket credentials are not configured.");
  }

  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const res = await fetch(`${SHIPROCKET_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.SHIPROCKET_EMAIL?.trim(),
      password: process.env.SHIPROCKET_PASSWORD?.trim(),
    }),
    cache: "no-store",
  });

  const data = await res.json();
  if (!res.ok || !data?.token) {
    throw new Error(data?.message || `Shiprocket auth failed (${res.status})`);
  }

  // Shiprocket tokens typically last ~10 days; cache for 8 days
  cachedToken = {
    token: data.token,
    expiresAt: Date.now() + 8 * 24 * 60 * 60 * 1000,
  };
  return cachedToken.token;
}

export async function checkShiprocketServiceability(
  deliveryPincode: string,
  weightKg = 0.5
): Promise<PincodeValidationResult | null> {
  if (!isShiprocketConfigured()) return null;

  const pickupPincode = process.env.SHIPROCKET_PICKUP_PINCODE?.trim() || "560038";
  const token = await getShiprocketToken();

  const url = `${SHIPROCKET_BASE}/courier/serviceability/?pickup_postcode=${encodeURIComponent(
    pickupPincode
  )}&delivery_postcode=${encodeURIComponent(deliveryPincode)}&weight=${weightKg}&cod=0`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  const json = await res.json();
  const couriers = json?.data?.available_courier_companies;
  if (!res.ok || !Array.isArray(couriers) || couriers.length === 0) {
    return {
      valid: false,
      estimatedTransitDays: 5,
      source: "SHIPROCKET",
      message: "This PIN code is currently unserviceable by courier partners.",
    };
  }

  const best = couriers.sort(
    (a: any, b: any) => Number(a.estimated_delivery_days || 5) - Number(b.estimated_delivery_days || 5)
  )[0];

  const days = Number(best.estimated_delivery_days || 4);
  return {
    valid: true,
    city: best.city || undefined,
    state: best.state || undefined,
    estimatedTransitDays: days,
    courierRecommended: best.courier_name,
    source: "SHIPROCKET",
    message: `Courier serviceable via ${best.courier_name} (~${days} business days transit).`,
  };
}

export interface CreateShiprocketShipmentParams {
  orderNumber: string;
  orderDateIso: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  streetAddress: string;
  landmark?: string | null;
  city: string;
  state: string;
  postalCode: string;
  subtotalRupees: number;
  items: Array<{
    name: string;
    sku: string;
    units: number;
    sellingPriceRupees: number;
  }>;
}

export async function createAndAssignShiprocketShipment(params: CreateShiprocketShipmentParams) {
  const token = await getShiprocketToken();
  const pickupLocation = process.env.SHIPROCKET_PICKUP_LOCATION?.trim() || "Primary";

  // 1. Create adhoc order in Shiprocket
  const createRes = await fetch(`${SHIPROCKET_BASE}/orders/create/adhoc`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      order_id: params.orderNumber,
      order_date: params.orderDateIso.slice(0, 16).replace("T", " "),
      pickup_location: pickupLocation,
      billing_customer_name: params.customerName,
      billing_last_name: "",
      billing_address: params.streetAddress,
      billing_address_2: params.landmark || "",
      billing_city: params.city,
      billing_pincode: params.postalCode,
      billing_state: params.state,
      billing_country: "India",
      billing_email: params.customerEmail,
      billing_phone: params.customerPhone,
      shipping_is_billing: true,
      order_items: params.items.map((item) => ({
        name: item.name,
        sku: item.sku,
        units: item.units,
        selling_price: item.sellingPriceRupees,
      })),
      payment_method: "Prepaid",
      sub_total: params.subtotalRupees,
      length: 22,
      breadth: 18,
      height: 12,
      weight: 0.5,
    }),
    cache: "no-store",
  });

  const createData = await createRes.json();
  if (!createRes.ok || !createData?.shipment_id) {
    throw new Error(createData?.message || `Shiprocket order create failed (${createRes.status})`);
  }

  const shiprocketOrderId = String(createData.order_id);
  const shiprocketShipmentId = String(createData.shipment_id);

  // 2. Assign AWB automatically
  const awbRes = await fetch(`${SHIPROCKET_BASE}/courier/assign/awb`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      shipment_id: createData.shipment_id,
    }),
    cache: "no-store",
  });

  const awbData = await awbRes.json();
  const awbPayload = awbData?.response?.data;
  const awbCode = awbPayload?.awb_code ? String(awbPayload.awb_code) : "";
  const courierName = awbPayload?.courier_name ? String(awbPayload.courier_name) : "Shiprocket Partner Courier";

  if (!awbRes.ok || !awbCode) {
    throw new Error(awbData?.message || "Shiprocket shipment created, but AWB assignment failed.");
  }

  return {
    shiprocketOrderId,
    shiprocketShipmentId,
    awbCode,
    courierName,
    trackingUrl: `https://shiprocket.co/tracking/${encodeURIComponent(awbCode)}`,
  };
}

export async function fetchShiprocketTrackingByAwb(awb: string) {
  const token = await getShiprocketToken();
  const res = await fetch(`${SHIPROCKET_BASE}/courier/track/awb/${encodeURIComponent(awb)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.message || `Shiprocket tracking lookup failed (${res.status})`);
  }
  return json;
}
