import test from 'node:test';
import assert from 'node:assert';
import { generatePotSignature, verifyPotSignature } from '../services/cryptoService.js';

test('Cryptographic Proof: HMAC signature generates and verifies genuine payload', () => {
  const payload = {
    potHash: '0xabc1234567890abcdef1234567890abcdef12345',
    userId: 'u_student_1',
    assignmentId: 'a2',
    depth: 88,
    score: 92,
    submittedAt: '2026-11-07T03:00:00.000Z',
  };

  const signature = generatePotSignature(payload);
  assert.ok(signature && typeof signature === 'string', 'Signature must be a non-empty string');

  const isValid = verifyPotSignature(payload, signature);
  assert.strictEqual(isValid, true, 'Original signature must be verified as authentic');
});

test('Cryptographic Proof: Tampered payload fails verification', () => {
  const payload = {
    potHash: '0xabc1234567890abcdef1234567890abcdef12345',
    userId: 'u_student_1',
    assignmentId: 'a2',
    depth: 88,
    score: 92,
    submittedAt: '2026-11-07T03:00:00.000Z',
  };

  const signature = generatePotSignature(payload);

  // Student tampers with score from 92 to 100
  const tamperedPayload = { ...payload, score: 100 };
  const isValid = verifyPotSignature(tamperedPayload, signature);
  assert.strictEqual(isValid, false, 'Tampered score must fail HMAC signature check');
});
