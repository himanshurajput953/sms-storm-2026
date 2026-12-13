import crypto from 'node:crypto';

const KEY_LENGTH = 64;

/**
 * Hash a plaintext password using Node's scrypt with a unique 16-byte random salt.
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Constant-time verification of a plaintext password against a stored scrypt hash.
 */
export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) return false;

  const derived = crypto.scryptSync(password, salt, KEY_LENGTH);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;

  return crypto.timingSafeEqual(derived, original);
}
