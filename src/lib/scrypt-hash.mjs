// @ts-check
import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

export const SCRYPT_PARAMS = Object.freeze({
  N: 32768,
  r: 8,
  p: 1,
  keyLength: 64,
  saltLength: 16,
  maxmem: 64 * 1024 * 1024,
});

const HASH_PREFIX = "scrypt";
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

/**
 * @param {string} value
 * @param {Buffer} salt
 * @returns {Promise<Buffer>}
 */
function deriveKey(value, salt) {
  return new Promise((resolve, reject) => {
    scryptCallback(
      value,
      salt,
      SCRYPT_PARAMS.keyLength,
      {
        N: SCRYPT_PARAMS.N,
        r: SCRYPT_PARAMS.r,
        p: SCRYPT_PARAMS.p,
        maxmem: SCRYPT_PARAMS.maxmem,
      },
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(derivedKey);
      },
    );
  });
}

/**
 * Hash a secret with scrypt and a random per-value salt.
 * The returned format is safe to store in environment variables.
 *
 * @param {string} value
 * @returns {Promise<string>}
 */
export async function hashSecret(value) {
  const salt = randomBytes(SCRYPT_PARAMS.saltLength);
  const derivedKey = await deriveKey(value, salt);

  return [
    HASH_PREFIX,
    SCRYPT_PARAMS.N,
    SCRYPT_PARAMS.r,
    SCRYPT_PARAMS.p,
    salt.toString("base64url"),
    derivedKey.toString("base64url"),
  ].join(":");
}

/**
 * @param {string} encoded
 * @returns {boolean}
 */
export function isSecretHash(encoded) {
  const parts = encoded.split(":");
  if (parts.length !== 6) {
    return false;
  }

  const [prefix, n, r, p, salt, hash] = parts;

  if (
    prefix !== HASH_PREFIX ||
    Number(n) !== SCRYPT_PARAMS.N ||
    Number(r) !== SCRYPT_PARAMS.r ||
    Number(p) !== SCRYPT_PARAMS.p ||
    !BASE64URL_PATTERN.test(salt) ||
    !BASE64URL_PATTERN.test(hash)
  ) {
    return false;
  }

  return (
    Buffer.from(salt, "base64url").length === SCRYPT_PARAMS.saltLength &&
    Buffer.from(hash, "base64url").length === SCRYPT_PARAMS.keyLength
  );
}

/**
 * Verify a secret against a stored scrypt hash in constant time.
 *
 * @param {string} value
 * @param {string} encoded
 * @returns {Promise<boolean>}
 */
export async function verifySecret(value, encoded) {
  if (!isSecretHash(encoded)) {
    return false;
  }

  const [, , , , salt, hash] = encoded.split(":");
  const expected = Buffer.from(hash, "base64url");
  const actual = await deriveKey(value, Buffer.from(salt, "base64url"));

  return (
    actual.length === expected.length && timingSafeEqual(actual, expected)
  );
}
