import { describe, it, expect, beforeAll } from "vitest";
import { signToken, verifyToken, isSignedForm } from "../access-token";

beforeAll(() => {
  process.env.TOKEN_SECRET = "unit-test-secret";
});

describe("access-token", () => {
  it("round-trips a signed token", () => {
    const t = signToken("abc123", 30)!;
    expect(t).toBeTruthy();
    expect(isSignedForm(t)).toBe(true);
    expect(verifyToken(t)).toBe("abc123");
  });

  it("rejects a tampered signature", () => {
    const t = signToken("abc123", 30)!;
    const bad = t.slice(0, -1) + (t.at(-1) === "A" ? "B" : "A");
    expect(verifyToken(bad)).toBeNull();
  });

  it("rejects an expired token", () => {
    const expired = signToken("abc123", -1)!; // exp in the past
    expect(verifyToken(expired)).toBeNull();
  });

  it("treats a bare token as not signed and unverifiable", () => {
    expect(isSignedForm("plaintoken")).toBe(false);
    expect(verifyToken("plaintoken")).toBeNull();
  });
});
