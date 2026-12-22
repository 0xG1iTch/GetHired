import { describe, expect, test } from "vitest";
import { createOAuthState, createPkcePair, pkceChallenge, verifyOAuthState } from "@/lib/oauth";

// ARCH-11 / RFC 9700: authorization code flow uses PKCE S256 and unpredictable state.
describe("OAuth helpers", () => {
  test("PKCE S256 challenge matches the RFC 7636 example", () => {
    expect(pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
  });

  test("PKCE pairs and state values are unpredictable and verifiable", () => {
    const first = createPkcePair();
    const second = createPkcePair();
    expect(first.method).toBe("S256");
    expect(first.challenge).toBe(pkceChallenge(first.verifier));
    expect(first.verifier).not.toBe(second.verifier);
    expect(first.verifier.length).toBeGreaterThanOrEqual(43);

    const state = createOAuthState();
    expect(state).not.toBe(createOAuthState());
    expect(verifyOAuthState(state, state)).toBe(true);
    expect(verifyOAuthState(state, `${state}x`)).toBe(false);
    expect(verifyOAuthState(state, null)).toBe(false);
  });
});
