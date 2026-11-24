import { describe, it, expect } from "vitest";
import { MockShippingProvider } from "../lib/providers/shipping/mock-shipping-provider";
import { formatINR } from "../lib/utils";

describe("Shipping & Currency Helpers", () => {
  const shipping = new MockShippingProvider();

  it("should validate valid 6-digit Indian PIN codes", async () => {
    const res = await shipping.validatePincode("560038");
    expect(res.valid).toBe(true);
    expect(res.state).toBe("Karnataka");
    expect(res.city).toBe("Bengaluru");
    expect(res.estimatedDays).toBeGreaterThan(0);
  });

  it("should identify Northern zones (Delhi 11xxxx)", async () => {
    const res = await shipping.validatePincode("110001");
    expect(res.valid).toBe(true);
    expect(res.state).toBe("Delhi");
    expect(res.estimatedDays).toBe(2);
  });

  it("should reject invalid PIN codes with incorrect lengths or characters", async () => {
    const tooShort = await shipping.validatePincode("56003");
    expect(tooShort.valid).toBe(false);

    const withLetters = await shipping.validatePincode("56003A");
    expect(withLetters.valid).toBe(false);
  });

  it("should format paise into Indian Rupees with symbol correctly", () => {
    expect(formatINR(99900)).toMatch(/₹\s?999/);
    expect(formatINR(119900)).toMatch(/₹\s?1,199/);
    expect(formatINR(24900)).toMatch(/₹\s?249/);
  });
});

