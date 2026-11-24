# purl & petal — Modular Provider Architecture

The application is structured to operate completely offline in a **₹0 infrastructure test run**, while maintaining strict separation of concerns through clean TypeScript interfaces.

```
                           ┌────────────────────────────┐
                           │      Next.js Front-end     │
                           └──────────────┬─────────────┘
                                          │
                     ┌────────────────────┼────────────────────┐
                     ▼                    ▼                    ▼
           ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
           │ PaymentProvider  │ │ ShippingProvider │ │   EmailService   │
           └─────────┬────────┘ └─────────┬────────┘ └─────────┬────────┘
                     │                    │                    │
          ┌──────────┴─────────┐ ┌────────┴────────┐ ┌─────────┴────────┐
          │                    │ │                 │ │                  │
          ▼                    ▼ ▼                 ▼ ▼                  ▼
    MockProvider      RazorpayAdapter  MockProvider  ShiprocketAdapter LocalSQLite  ResendAdapter
   (Local Simulation)   (Production)  (Local Engine)   (Production)     (Sandbox)    (Production)
```

## 1. Payment Provider Interface
Located at `src/lib/providers/payment/types.ts`:
```typescript
export interface PaymentProvider {
  name: string;
  createPayment(input: CreatePaymentInput): Promise<PaymentResult>;
  verifyPayment(input: VerifyPaymentInput): Promise<PaymentResult>;
  refund(input: RefundInput): Promise<RefundResult>;
}
```
Switching from mock to live Razorpay requires setting:
```ini
PAYMENT_PROVIDER="razorpay"
RAZORPAY_KEY_ID="rzp_live_..."
RAZORPAY_KEY_SECRET="..."
```

## 2. Shipping Provider Interface
Located at `src/lib/providers/shipping/types.ts`:
```typescript
export interface ShippingProvider {
  name: string;
  validatePincode(pincode: string): Promise<PincodeValidationResult>;
  createShipment(input: CreateShipmentInput): Promise<ShipmentResult>;
  updateStatus(shipmentId: string, status: ShippingStatus): Promise<ShipmentResult>;
}
```
Currently handles:
- 6-digit Indian PIN code zone lookup and delivery day estimation
- Unique consignment numbers (`PNP-TRK-XXXXXX-XXX`)
- Status progression (`ORDER_RECEIVED` -> `PROCESSING` -> `PACKED` -> `SHIPPED` -> `OUT_FOR_DELIVERY` -> `DELIVERED`)

## 3. Email Provider Interface
Located at `src/lib/providers/email/email-service.ts`:
- Saves all transactional HTML emails locally to the `LocalEmail` table in SQLite.
- Enables the Admin Email Preview Sandbox at `/admin/emails` for visual inspection of customer notifications.

## 4. Monetary Calculations (Paise Architecture)
All database prices, subtotal calculations, coupons, and orders are stored as **integer paise** (1 Rupee = 100 Paise).
- ₹999 &rarr; `99900`
- ₹79 &rarr; `7900`
This completely eliminates floating-point rounding inaccuracies.

