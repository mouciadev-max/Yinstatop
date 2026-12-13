import { randomBytes, scrypt } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

/**
 * Hash a plain-text password using scrypt.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, 32)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

/**
 * Verify a plain-text password against a scrypt hash.
 */
export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  try {
    const [salt, key] = passwordHash.split(":");
    const derivedKey = (await scryptAsync(password, salt, 32)) as Buffer;
    return derivedKey.toString("hex") === key;
  } catch {
    return false;
  }
}
