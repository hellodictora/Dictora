import { describe, expect, it } from "vitest";
import { paymentMethods, paymentReadiness } from "./payment-readiness";
describe("Inactive payment methods", () => {
  it.each(paymentMethods)("keeps $id inactive before setup", (method) => {
    expect(paymentReadiness(method.id).enabled).toBe(false);
  });
  it("keeps PayPal and Venmo separately credential-gated", () => {
    expect(paymentReadiness("paypal").state).toBe("credentials_pending");
    expect(paymentReadiness("venmo").state).toBe("credentials_pending");
  });
});
