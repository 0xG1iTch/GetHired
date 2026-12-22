// OAuth helpers for provider linking (ARCH-11, RFC 9700).
// Routes must keep state and PKCE verifier server-side; tokens never enter a contract.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const base64url = (value: Buffer): string => value.toString("base64url");

export function createOAuthState(): string {
  return base64url(randomBytes(32));
}

// RFC 7636 S256: BASE64URL(SHA256(ASCII(verifier))).
export function pkceChallenge(verifier: string): string {
  return base64url(createHash("sha256").update(verifier).digest());
}

export function createPkcePair(): { verifier: string; challenge: string; method: "S256" } {
  const verifier = base64url(randomBytes(32));
  return { verifier, challenge: pkceChallenge(verifier), method: "S256" };
}

export function verifyOAuthState(expected: string, received: string | null | undefined): boolean {
  if (!received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}
