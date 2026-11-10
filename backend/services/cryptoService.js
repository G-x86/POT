import crypto from 'node:crypto';

const POT_SECRET = process.env.POT_HMAC_SECRET || 'pot-socratic-academic-integrity-seal-2026';

/**
 * Computes an immutable cryptographic HMAC-SHA256 signature for a student's
 * Proof-of-Thought submission to guarantee tamper-proof authenticity.
 */
export function generatePotSignature(payload) {
  const { potHash, userId, assignmentId, depth, score, submittedAt } = payload;
  const canonicalString = `${potHash}|${userId}|${assignmentId}|${depth}|${score}|${submittedAt}`;
  return crypto.createHmac('sha256', POT_SECRET).update(canonicalString).digest('hex');
}

/**
 * Verifies whether a given submission payload matches the cryptographic signature.
 * Returns true if authentic, false if tampered with.
 */
export function verifyPotSignature(payload, signature) {
  if (!signature || typeof signature !== 'string') return false;
  const expected = generatePotSignature(payload);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
  } catch {
    return false;
  }
}
