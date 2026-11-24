import {
  ShippingProvider,
  ShippingStatus,
  PincodeValidationResult,
  CreateShipmentInput,
  ShipmentResult,
} from "./types";
import { prisma } from "@/lib/prisma";

export class MockShippingProvider implements ShippingProvider {
  name = "MOCK_EXPRESS_LOGISTICS";

  async validatePincode(pincode: string): Promise<PincodeValidationResult> {
    const clean = pincode.trim().replace(/\s+/g, "");
    if (!/^\d{6}$/.test(clean)) {
      return {
        valid: false,
        estimatedDays: 4,
        message: "PIN code must be exactly 6 digits.",
      };
    }

    const firstTwo = clean.slice(0, 2);
    let state = "India";
    let city = "Standard Zone";
    let estimatedDays = 4;

    switch (firstTwo) {
      case "11":
        state = "Delhi";
        city = "New Delhi";
        estimatedDays = 2;
        break;
      case "12":
      case "13":
        state = "Haryana";
        city = "Gurugram / Faridabad";
        estimatedDays = 3;
        break;
      case "20":
      case "21":
      case "22":
        state = "Uttar Pradesh";
        city = "Noida / Lucknow";
        estimatedDays = 3;
        break;
      case "30":
      case "31":
        state = "Rajasthan";
        city = "Jaipur";
        estimatedDays = 3;
        break;
      case "38":
      case "39":
        state = "Gujarat";
        city = "Ahmedabad / Surat";
        estimatedDays = 3;
        break;
      case "40":
      case "41":
        state = "Maharashtra";
        city = "Mumbai / Pune";
        estimatedDays = 2;
        break;
      case "50":
        state = "Telangana";
        city = "Hyderabad";
        estimatedDays = 3;
        break;
      case "56":
      case "57":
        state = "Karnataka";
        city = "Bengaluru";
        estimatedDays = 3;
        break;
      case "60":
        state = "Tamil Nadu";
        city = "Chennai";
        estimatedDays = 3;
        break;
      case "68":
      case "69":
        state = "Kerala";
        city = "Kochi / Thiruvananthapuram";
        estimatedDays = 4;
        break;
      case "70":
        state = "West Bengal";
        city = "Kolkata";
        estimatedDays = 4;
        break;
      default:
        state = "Domestic Delivery";
        city = "Metropolitan / Express Hub";
        estimatedDays = 4;
    }

    return {
      valid: true,
      state,
      city,
      estimatedDays,
      message: `Verified: Express dispatch to ${city}, ${state} in ~${estimatedDays} days.`,
    };
  }

  async createShipment(input: CreateShipmentInput): Promise<ShipmentResult> {
    const trackingNumber = `PNP-TRK-${Date.now().toString().slice(-6)}-${Math.floor(
      100 + Math.random() * 900
    )}`;

    const pResult = await this.validatePincode(input.address.postalCode);

    const shipment = await prisma.shipment.create({
      data: {
        orderId: input.orderId,
        provider: "MOCK",
        trackingNumber,
        carrier: "Purl Express Botanical Logistics",
        status: "ORDER_RECEIVED",
        estimatedDeliveryDays: pResult.estimatedDays,
        notes: `Simulated courier assignment for ${input.customerName}`,
      },
    });

    return {
      shipmentId: shipment.id,
      trackingNumber: shipment.trackingNumber,
      carrier: shipment.carrier,
      status: "ORDER_RECEIVED",
      estimatedDeliveryDays: shipment.estimatedDeliveryDays,
    };
  }

  async updateStatus(shipmentId: string, status: ShippingStatus): Promise<ShipmentResult> {
    const shipment = await prisma.shipment.update({
      where: { id: shipmentId },
      data: {
        status,
        dispatchedAt: status === "SHIPPED" ? new Date() : undefined,
        deliveredAt: status === "DELIVERED" ? new Date() : undefined,
      },
    });

    // Also sync the parent order's shippingStatus
    await prisma.order.update({
      where: { id: shipment.orderId },
      data: {
        shippingStatus: status,
        status: status === "DELIVERED" ? "DELIVERED" : status === "SHIPPED" ? "SHIPPED" : "PROCESSING",
      },
    });

    return {
      shipmentId: shipment.id,
      trackingNumber: shipment.trackingNumber,
      carrier: shipment.carrier,
      status: shipment.status as ShippingStatus,
      estimatedDeliveryDays: shipment.estimatedDeliveryDays,
    };
  }
}

