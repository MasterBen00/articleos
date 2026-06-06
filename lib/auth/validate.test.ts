import { describe, it, expect } from "vitest";
import { validateSignUp } from "./validate";

describe("validateSignUp", () => {
  it("accepts a valid email and password", () => {
    expect(validateSignUp("user@example.com", "longenough")).toBeNull();
  });

  it("rejects a malformed email", () => {
    expect(validateSignUp("not-an-email", "longenough")).toMatch(/email/i);
    expect(validateSignUp("a@b", "longenough")).toMatch(/email/i);
  });

  it("rejects a short password", () => {
    expect(validateSignUp("user@example.com", "short")).toMatch(/8 characters/);
  });
});
