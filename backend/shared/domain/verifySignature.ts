import { createHmac, timingSafeEqual } from 'crypto';
import { SignatureCheck } from '../interfaces/webhookEvent';
import { SIGNATURE_PATTERN } from '../utils/constants/webhook';

// Checks X-Signature against an HMAC-SHA256 of the raw bytes; re-serialised JSON would break genuine signatures
export const verifySignature = (
  rawBody: Buffer,
  header: string | string[] | undefined,
  secret: string
): SignatureCheck => {
  if (header === undefined || header === '') {
    return { ok: false, reason: 'missing_signature' };
  }

  // A repeated header arrives as an array and is never valid
  if (Array.isArray(header)) {
    return { ok: false, reason: 'malformed_signature' };
  }

  const match = SIGNATURE_PATTERN.exec(header.trim());
  if (!match) {
    return { ok: false, reason: 'malformed_signature' };
  }

  // Constant-time compare; both are 32 bytes, and timingSafeEqual throws on unequal lengths
  const received = Buffer.from(match[1].toLowerCase(), 'hex');
  const expected = createHmac('sha256', secret).update(rawBody).digest();
  return received.length === expected.length &&
    timingSafeEqual(received, expected)
    ? { ok: true }
    : { ok: false, reason: 'signature_mismatch' };
};
