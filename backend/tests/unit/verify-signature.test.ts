import { createHmac } from 'crypto';
import { verifySignature } from '../../shared/domain/verify-signature';

const SECRET = 'unit-secret';
const body = Buffer.from('{"event_id":"e1","run_id":"r1"}');
const sign = (bytes: Buffer, secret = SECRET) =>
  createHmac('sha256', secret).update(bytes).digest('hex');

describe('verifySignature', () => {
  const valid = `sha256=${sign(body)}`;

  it.each([
    ['lowercase hex', valid],
    ['uppercase hex', `sha256=${sign(body).toUpperCase()}`],
    ['surrounding whitespace', `  ${valid}  `],
    ['uppercase prefix', valid.replace('sha256', 'SHA256')],
  ])('accepts %s', (_case, header) => {
    expect(verifySignature(body, header, SECRET)).toEqual({ ok: true });
  });

  it.each([
    ['missing header', undefined, 'missing_signature'],
    ['empty header', '', 'missing_signature'],
    ['no prefix', sign(body), 'malformed_signature'],
    [
      'wrong algorithm',
      `sha1=${sign(body).slice(0, 40)}`,
      'malformed_signature',
    ],
    ['63 hex chars', `sha256=${sign(body).slice(1)}`, 'malformed_signature'],
    ['non-hex chars', `sha256=${'z'.repeat(64)}`, 'malformed_signature'],
    ['repeated header joined', `${valid}, ${valid}`, 'malformed_signature'],
    ['repeated header array', [valid, valid], 'malformed_signature'],
    ['wrong secret', `sha256=${sign(body, 'other')}`, 'signature_mismatch'],
  ])('rejects %s', (_case, header, reason) => {
    expect(verifySignature(body, header, SECRET)).toEqual({
      ok: false,
      reason,
    });
  });

  it('rejects a body changed after signing', () => {
    const tampered = Buffer.from(body.toString().replace('e1', 'e2'));
    expect(verifySignature(tampered, valid, SECRET)).toEqual({
      ok: false,
      reason: 'signature_mismatch',
    });
  });

  it('signs the exact bytes, so re-formatted JSON does not verify', () => {
    const reformatted = Buffer.from(
      JSON.stringify(JSON.parse(body.toString()), null, 2)
    );
    expect(verifySignature(reformatted, valid, SECRET).ok).toBe(false);
  });
});
