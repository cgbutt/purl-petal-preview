import { describe, it, expect } from "vitest";
import { estimateIndiaPincode } from "../lib/providers/shipping/pincode-estimator";
import { calculateShippingFeePaise, getRemainingForFreeShippingPaise } from "../lib/shipping-rules";
import { formatINR } from "../lib/utils";

describe("Shipping Estimator & Currency Helpers", () => {
  it("should validate valid 6-digit Indian PIN codes", () => {
    const res = estimateIndiaPincode("560038");
    expect(res.valid).toBe(true);
    expect(res.state).toBe("Karnataka");
    expect(res.city).toBe("Bengaluru");
    expect(res.estimatedTransitDays).toBeGreaterThan(0);
    expect(res.source).toBe("ESTIMATOR");
  });

  it("should identify Northern zones (Delhi 11xxxx)", () => {
    const res = estimateIndiaPincode("110001");
    expect(res.valid).toBe(true);
    expect(res.state).toBe("Delhi (NCR)");
    expect(res.estimatedTransitDays).toBe(3);
  });

  it("should reject invalid PIN codes or leading zero", () => {
    expect(estimateIndiaPincode("56003").valid).toBe(false);
    expect(estimateIndiaPincode("012345").valid).toBe(false);
    expect(estimateIndiaPincode("56003A").valid).toBe(false);
  });

  it("should format paise into Indian Rupees with symbol correctly", () => {
    expect(formatINR(99900)).toMatch(/₹\s?999/);
    expect(formatINR(119900)).toMatch(/₹\s?1,199/);
    expect(formatINR(24900)).toMatch(/₹\s?249/);
  });

  it("should apply consistent free-shipping threshold rule across ₹998, ₹999, and ₹1,000", () => {
    expect(calculateShippingFeePaise({ subtotalPaise: 99800 })).toBe(7900);
    expect(getRemainingForFreeShippingPaise(99800)).toBe(100);

    expect(calculateShippingFeePaise({ subtotalPaise: 99900 })).toBe(0);
    expect(getRemainingForFreeShippingPaise(99900)).toBe(0);

    expect(calculateShippingFeePaise({ subtotalPaise: 100000 })).toBe(0);
    expect(calculateShippingFeePaise({ subtotalPaise: 50000, hasFreeShippingCoupon: true })).toBe(0);
  });
});
