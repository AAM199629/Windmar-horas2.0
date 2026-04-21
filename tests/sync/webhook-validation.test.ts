/**
 * P0 — Webhook signature validation tests
 * Ensures Zoho webhook payloads cannot be spoofed.
 */

import { describe, it, expect, vi } from "vitest";
import crypto from "crypto";
import { validateWebhookSignature } from "@/lib/zoho/validate-webhook";

const SECRET = "test-secret-key-windmar-pr";

function makeSignature(body: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(body).digest("hex");
}

describe("validateWebhookSignature", () => {
  it("returns true for a valid HMAC-SHA256 signature", () => {
    const body = JSON.stringify({ event: "deal.created", id: "abc123" });
    const signature = makeSignature(body, SECRET);
    expect(validateWebhookSignature(body, signature, SECRET)).toBe(true);
  });

  it("returns false for an invalid (tampered) signature", () => {
    const body = JSON.stringify({ event: "deal.created", id: "abc123" });
    const wrongSignature = makeSignature(body, "wrong-secret");
    expect(validateWebhookSignature(body, wrongSignature, SECRET)).toBe(false);
  });

  it("returns false when signature is null", () => {
    const body = JSON.stringify({ event: "deal.created", id: "abc123" });
    expect(validateWebhookSignature(body, null, SECRET)).toBe(false);
  });

  it("returns true for empty body with valid signature (edge case)", () => {
    const body = "";
    const signature = makeSignature(body, SECRET);
    expect(validateWebhookSignature(body, signature, SECRET)).toBe(true);
  });

  it("uses timing-safe comparison (Buffer.from + timingSafeEqual)", () => {
    // Spy on crypto.timingSafeEqual to verify it is called
    const timingSafeEqualSpy = vi.spyOn(crypto, "timingSafeEqual");

    const body = JSON.stringify({ event: "user.updated", id: "xyz789" });
    const signature = makeSignature(body, SECRET);
    validateWebhookSignature(body, signature, SECRET);

    expect(timingSafeEqualSpy).toHaveBeenCalledOnce();
    timingSafeEqualSpy.mockRestore();
  });

  it("returns false when signature has incorrect length (different from expected)", () => {
    const body = "some-payload";
    // Provide a signature that is definitely the wrong length
    const shortSignature = "deadbeef";
    expect(validateWebhookSignature(body, shortSignature, SECRET)).toBe(false);
  });
});
