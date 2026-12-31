// The verifier from Kobi Core. Keep it the same as clients/js/kobi.js in https://github.com/whoamimi/kobi
import { createHash, createPublicKey, verify } from 'node:crypto';

const CERTIFICATE = 'https://github.com/whoamimi/kobi/certificate/v1';
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

/** RFC 8785 for evidence records, which hold no fractions and have ASCII keys. */
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
}

/**
 * Checks a certificate file without contacting Kobi: the signature, and that the evidence is what was signed.
 * It cannot know about revocations. `authentic` says nothing about who wrote the content or whether it is right.
 *
 * @param bundle the certificate file, parsed
 * @param publicKeys trusted public keys in PEM format. Never take them from the same place as the bundle
 */
export function verifyBundle(bundle, publicKeys) {
  const fail = (reason) => ({ authentic: false, reason });
  try {
    const { payloadType, payload, signatures } = bundle.envelope;
    const bytes = Buffer.from(payload, 'base64');
    const signed = Buffer.concat([Buffer.from(`DSSEv1 ${Buffer.byteLength(payloadType)} ${payloadType} ${bytes.length} `), bytes]);
    const keys = publicKeys.map((pem) => createPublicKey(pem));
    if (!keys.every((k) => k.asymmetricKeyType === 'ed25519')) return fail('Only Ed25519 keys are supported');
    const ok = signatures.some((s) => keys.some((key) => verify(null, signed, key, Buffer.from(s.sig, 'base64'))));
    if (!ok) return fail('No signature by a trusted key');
    const certificate = JSON.parse(bytes);
    if (certificate.predicateType !== CERTIFICATE) return fail('Not a Kobi certificate');
    if (sha256(canonical(bundle.evidence)) !== certificate.predicate.evidence.digest.sha256) return fail('The evidence has been altered');
    return { authentic: true, certificate };
  } catch (e) {
    return fail(`Unreadable certificate: ${e.message}`);
  }
}
