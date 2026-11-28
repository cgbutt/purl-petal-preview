export type ShippingStatus =
  | "AWAITING_PAYMENT"
  | "PREPARING"
  | "PACKED"
  | "SHIPPED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export interface PincodeValidationResult {
  valid: boolean;
  city?: string;
  state?: string;
  estimatedTransitDays: number;
  courierRecommended?: string;
  source: "SHIPROCKET" | "ESTIMATOR";
  message?: string;
}

export interface ManualShipmentInput {
  orderId: string;
  courierName: string;
  trackingNumber: string;
  trackingUrl?: string;
  estimatedDeliveryDays?: number;
  notes?: string;
  markShipped?: boolean;
}

export interface ShipmentRecordResult {
  shipmentId: string;
  provider: string;
  trackingNumber: string;
  carrier: string;
  trackingUrl: string | null;
  status: string;
  estimatedDeliveryDays: number;
  shiprocketOrderId?: string | null;
  shiprocketShipmentId?: string | null;
  alreadyExisted?: boolean;
}
