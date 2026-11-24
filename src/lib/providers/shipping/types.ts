export type ShippingStatus =
  | "ORDER_RECEIVED"
  | "PROCESSING"
  | "PACKED"
  | "SHIPPED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED";

export interface PincodeValidationResult {
  valid: boolean;
  city?: string;
  state?: string;
  estimatedDays: number;
  message?: string;
}

export interface CreateShipmentInput {
  orderId: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
  };
}

export interface ShipmentResult {
  shipmentId: string;
  trackingNumber: string;
  carrier: string;
  status: ShippingStatus;
  estimatedDeliveryDays: number;
}

export interface ShippingProvider {
  name: string;
  validatePincode(pincode: string): Promise<PincodeValidationResult>;
  createShipment(input: CreateShipmentInput): Promise<ShipmentResult>;
  updateStatus(shipmentId: string, status: ShippingStatus): Promise<ShipmentResult>;
}

