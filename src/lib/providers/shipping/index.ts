import { ShippingProvider } from "./types";
import { MockShippingProvider } from "./mock-shipping-provider";

export function getShippingProvider(): ShippingProvider {
  return new MockShippingProvider();
}

export * from "./types";

