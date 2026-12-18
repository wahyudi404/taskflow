import { describe, expect, it } from "vitest";
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  isValidEmail,
  normalizeEmail,
  validateLoginInput,
  validateRegisterInput,
  verifyPassword,
} from "@/lib/auth";

describe("hashPassword / verifyPassword", () => {
  it("verifies the correct password", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(await verifyPassword("wrong password", hash)).toBe(false);
  });

  it("stores a self-describing scrypt hash, never the password", async () => {
    const hash = await hashPassword("super-secret-123");
    expect(hash).toMatch(/^scrypt\$16384\$8\$1\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(hash).not.toContain("super-secret-123");
  });

  it("uses a fresh salt, so equal passwords hash differently", async () => {
    const [a, b] = await Promise.all([
      hashPassword("same-password"),
      hashPassword("same-password"),
    ]);
    expect(a).not.toBe(b);
    expect(await verifyPassword("same-password", a)).toBe(true);
    expect(await verifyPassword("same-password", b)).toBe(true);
  });

  it("rejects malformed or tampered hashes without throwing", async () => {
    expect(await verifyPassword("whatever", "")).toBe(false);
    expect(await verifyPassword("whatever", "plaintext")).toBe(false);
    expect(await verifyPassword("whatever", "bcrypt$10$abcdef")).toBe(false);
    expect(await verifyPassword("whatever", "scrypt$999999999$8$1$c2FsdA==$aGFzaA==")).toBe(false);
    const hash = await hashPassword("real-password");
    const tampered = hash.slice(0, -4) + "AAAA";
    expect(await verifyPassword("real-password", tampered)).toBe(false);
  });
});

describe("session tokens", () => {
  it("generates unique, URL-safe tokens", () => {
    const tokens = new Set(Array.from({ length: 100 }, generateSessionToken));
    expect(tokens.size).toBe(100);
    for (const token of tokens) {
      expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(token.length).toBeGreaterThanOrEqual(40);
    }
  });

  it("hashes tokens deterministically and never returns the token", () => {
    const token = generateSessionToken();
    const hash = hashSessionToken(token);
    expect(hash).toBe(hashSessionToken(token));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toBe(token);
    expect(hashSessionToken(generateSessionToken())).not.toBe(hash);
  });
});

describe("email helpers", () => {
  it("normalizes case and surrounding space", () => {
    expect(normalizeEmail("  Wahyudi@Example.COM ")).toBe("wahyudi@example.com");
  });

  it("accepts ordinary addresses and rejects broken ones", () => {
    expect(isValidEmail("you@example.com")).toBe(true);
    expect(isValidEmail("first.last+tag@sub.example.co.id")).toBe(true);
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("no-at-sign")).toBe(false);
    expect(isValidEmail("missing@dot")).toBe(false);
    expect(isValidEmail("spaces in@example.com")).toBe(false);
    expect(isValidEmail("@example.com")).toBe(false);
  });
});

describe("validateRegisterInput", () => {
  const valid = {
    name: "Wahyudi",
    email: "wahyudi@example.com",
    password: "password-123",
    confirmPassword: "password-123",
  };

  it("accepts valid input", () => {
    expect(validateRegisterInput(valid)).toEqual({});
  });

  it("requires a name", () => {
    expect(validateRegisterInput({ ...valid, name: "  " }).name).toBeTruthy();
  });

  it("rejects a malformed email", () => {
    expect(validateRegisterInput({ ...valid, email: "not-an-email" }).email).toBeTruthy();
  });

  it("enforces the minimum password length", () => {
    const errors = validateRegisterInput({
      ...valid,
      password: "short",
      confirmPassword: "short",
    });
    expect(errors.password).toContain("at least 8");
  });

  it("rejects a mismatched confirmation", () => {
    const errors = validateRegisterInput({ ...valid, confirmPassword: "password-456" });
    expect(errors.confirmPassword).toBe("Passwords do not match.");
  });
});

describe("validateLoginInput", () => {
  it("accepts valid input", () => {
    expect(
      validateLoginInput({ email: "wahyudi@example.com", password: "anything" }),
    ).toEqual({});
  });

  it("requires email and password", () => {
    const errors = validateLoginInput({ email: "", password: "" });
    expect(errors.email).toBeTruthy();
    expect(errors.password).toBeTruthy();
  });

  it("rejects a malformed email", () => {
    expect(validateLoginInput({ email: "nope", password: "x" }).email).toBeTruthy();
  });
});
