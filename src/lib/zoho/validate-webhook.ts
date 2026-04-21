import crypto from "crypto";

/**
 * Validates a Zoho webhook HMAC-SHA256 signature.
 *
 * @param body      Raw request body string
 * @param signature Signature from the `X-Zoho-Webhook-Signature` header (or null if absent)
 * @param secret    Webhook secret shared with Zoho
 * @returns         true if the signature is valid, false otherwise
 */
export function validateWebhookSignature(
  body: string,
  signature: string | null,
  secret: string
): boolean {
  if (signature === null) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex");

  // Use timing-safe comparison to prevent timing attacks
  const expectedBuffer = Buffer.from(expected, "hex");
  const signatureBuffer = Buffer.from(signature, "hex");

  if (expectedBuffer.length !== signatureBuffer.length) return false;

  return crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
}
