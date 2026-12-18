import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
  type ScryptOptions,
} from "node:crypto";

// Pure auth primitives: password hashing, session tokens, and input
// validation. Nothing here touches the database or cookies, so every
// function is unit-testable. Server-side session handling lives in
// src/lib/session.ts.

function scryptAsync(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

// OWASP-recommended scrypt cost for interactive logins. Stored in the
// hash string so parameters can be raised later without breaking
// existing hashes.
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const NAME_MAX_LENGTH = 80;
export const EMAIL_MAX_LENGTH = 254;

/**
 * Hash a password with scrypt and a fresh random salt.
 * Stored format: scrypt$<N>$<r>$<p>$<salt base64>$<hash base64>
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const derived = await scryptAsync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("base64"),
    derived.toString("base64"),
  ].join("$");
}

/**
 * Verify a password against a stored hash in constant time.
 * Returns false for malformed hashes instead of throwing, so a corrupt
 * row behaves exactly like a wrong password.
 */
export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  // Reject absurd parameters from a tampered hash before doing work.
  if (
    !Number.isInteger(n) || n < 1024 || n > 1048576 ||
    !Number.isInteger(r) || r < 1 || r > 32 ||
    !Number.isInteger(p) || p < 1 || p > 16
  ) {
    return false;
  }

  let salt: Buffer;
  let expected: Buffer;
  try {
    salt = Buffer.from(parts[4], "base64");
    expected = Buffer.from(parts[5], "base64");
  } catch {
    return false;
  }
  if (salt.length === 0 || expected.length === 0 || expected.length > 256) {
    return false;
  }

  const derived = await scryptAsync(password, salt, expected.length, {
    N: n,
    r,
    p,
  });
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

/** A fresh, unguessable session token for the cookie (256 bits). */
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * What the database stores instead of the token itself, so a database
 * leak does not hand out live sessions.
 */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// Deliberately simple: one @, a dot in the domain, no spaces. Full
// RFC 5322 validation rejects real addresses; deliverability is what
// actually matters and only a confirmation email can prove that.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return email.length <= EMAIL_MAX_LENGTH && EMAIL_PATTERN.test(email);
}

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type FieldErrors = Partial<
  Record<"name" | "email" | "password" | "confirmPassword", string>
>;

export function validateRegisterInput(input: RegisterInput): FieldErrors {
  const errors: FieldErrors = {};

  const name = input.name.trim();
  if (!name) {
    errors.name = "Please enter your name.";
  } else if (name.length > NAME_MAX_LENGTH) {
    errors.name = `Name must be ${NAME_MAX_LENGTH} characters or fewer.`;
  }

  const email = normalizeEmail(input.email);
  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!input.password) {
    errors.password = "Please choose a password.";
  } else if (input.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  } else if (input.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = "Please repeat your password.";
  } else if (input.password && input.confirmPassword !== input.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

export function validateLoginInput(input: LoginInput): FieldErrors {
  const errors: FieldErrors = {};

  const email = normalizeEmail(input.email);
  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!input.password) {
    errors.password = "Please enter your password.";
  } else if (input.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }

  return errors;
}
