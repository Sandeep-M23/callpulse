import { createHmac, timingSafeEqual } from 'crypto';
import { SignatureCheck } from '../interfaces/webhook-event';

const SIGNATURE_PATTERN = /^sha256=([0-9a-f]{64})$/i;

/**
 * Checks `X-Signature: sha256=<hex>` against an HMAC-SHA256 of the exact
 * bytes received. Must run on the raw body: re-serialising parsed JSON would
 * change whitespace or key order and break genuine signatures.
 */
export const verifySignature = (
  rawBody: Buffer,
  header: string | string[] | undefined,
  secret: string
): SignatureCheck => {
  if (header === undefined || header === '') {
    return { ok: false, reason: 'missing_signature' };
  }
  // A repeated header arrives as an array (or comma-joined): never valid.
  if (Array.isArray(header)) {
    return { ok: false, reason: 'malformed_signature' };
  }

  const match = SIGNATURE_PATTERN.exec(header.trim());
  if (!match) {
    return { ok: false, reason: 'malformed_signature' };
  }

  const received = Buffer.from(match[1].toLowerCase(), 'hex');
  const expected = createHmac('sha256', secret).update(rawBody).digest();

  // Both are 32 bytes here; timingSafeEqual throws on unequal lengths.
  return received.length === expected.length &&
    timingSafeEqual(received, expected)
    ? { ok: true }
    : { ok: false, reason: 'signature_mismatch' };
};
