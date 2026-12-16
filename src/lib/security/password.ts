/**
 * Password handling and strength evaluation utilities.
 *
 * SECURITY NOTE:
 * Demo mode hashes passwords using salted SHA-256 / PBKDF2-style iteration via
 * Web Crypto (`crypto.subtle`) so plaintext passwords are NEVER persisted in
 * browser storage. Demo mode is NOT a replacement for server-side Argon2/bcrypt
 * or Supabase Auth in production.
 */

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Too weak" | "Weak" | "Fair" | "Good" | "Strong";
  checks: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
}

export function evaluatePasswordStrength(
  password: string,
): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  if (!password) {
    return { score: 0, label: "Too weak", checks };
  }

  const passed = Object.values(checks).filter(Boolean).length;
  if (!checks.minLength || passed <= 2) {
    return { score: 1, label: "Weak", checks };
  }
  if (passed === 3) {
    return { score: 2, label: "Fair", checks };
  }
  if (passed === 4) {
    return { score: 3, label: "Good", checks };
  }
  return { score: 4, label: "Strong", checks };
}

export function createSalt(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.subtle) {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
  }
  // Fallback deterministic mixing only if subtle crypto is unavailable in a restricted runtime
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < data.length; i += 1) {
    const ch = data[i] ?? 0;
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

export async function hashPassword(
  password: string,
  existingSalt?: string,
): Promise<{ hash: string; salt: string }> {
  const salt = existingSalt ?? createSalt();
  let current = `${salt}:${password}:vybe-demo-v2`;
  for (let round = 0; round < 64; round += 1) {
    current = await sha256Hex(`${salt}:${current}:${round}`);
  }
  return { hash: current, salt };
}

export async function verifyPassword(
  password: string,
  expectedHash: string,
  salt: string,
): Promise<boolean> {
  const { hash } = await hashPassword(password, salt);
  if (hash.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i += 1) {
    diff |= hash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}
