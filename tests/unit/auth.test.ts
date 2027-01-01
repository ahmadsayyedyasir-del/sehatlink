import { describe, expect, it } from "vitest";
import { homePath, safeReturnPath } from "../../lib/auth/paths";
import { parseForm, signInSchema, signUpSchema } from "../../lib/validation/auth";

const good = { fullName: "Test Person", email: "person@example.com", password: "12345678" };

describe("sign-up check", () => {
  it("accepts good input and trims the name and email", () => {
    const { data } = parseForm(signUpSchema, {
      ...good,
      fullName: "  Test Person ",
      email: " person@example.com ",
    });
    expect(data).toEqual(good);
  });

  it("names the problem of each field", () => {
    const { errors } = parseForm(signUpSchema, { fullName: "  ", email: "no", password: "1234567" });
    expect(errors).toEqual({
      fullName: "fullNameRequired",
      email: "emailInvalid",
      password: "passwordTooShort",
    });
  });

  it("limits length", () => {
    const { errors } = parseForm(signUpSchema, {
      ...good,
      fullName: "a".repeat(101),
      password: "a".repeat(73),
    });
    expect(errors).toEqual({ fullName: "fullNameTooLong", password: "passwordTooLong" });
  });

  it("does not pass a role through", () => {
    expect(parseForm(signUpSchema, { ...good, role: "admin" }).data).not.toHaveProperty("role");
  });
});

describe("sign-in check", () => {
  it("does not apply the length rule of new passwords", () => {
    expect(parseForm(signInSchema, { email: good.email, password: "abc" }).errors).toBeUndefined();
  });

  it("needs a password", () => {
    const { errors } = parseForm(signInSchema, { email: good.email, password: "" });
    expect(errors).toEqual({ password: "passwordRequired" });
  });
});

describe("safeReturnPath", () => {
  it.each(["/", "/patient", "/doctors/abc?slot=1#top"])("keeps %s", (path) => {
    expect(safeReturnPath(path)).toBe(path);
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/a/..//evil.example",
    "/.//evil.example",
    "javascript:alert(1)",
    "patient",
    "",
    `/${"a".repeat(600)}`,
    undefined,
    ["/patient"],
  ])("refuses %j", (value) => {
    expect(safeReturnPath(value)).toBeNull();
  });

  it("sends each role to its own page", () => {
    expect(homePath("doctor")).toBe("/doctor");
  });
});
