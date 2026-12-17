import { describe, expect, test } from "bun:test";

import { initialsFor, personName } from "./personLabel";

describe("personName", () => {
  test("shows the Omni account name over the handle", () => {
    expect(personName({ name: "Aurora Westbrook", username: "aurora" })).toBe(
      "Aurora Westbrook",
    );
  });

  test("falls back to the handle, then to Unknown", () => {
    expect(personName({ name: " ", username: "aurora" })).toBe("aurora");
    expect(personName(null)).toBe("Unknown");
  });
});

describe("initialsFor", () => {
  test("takes the first letters of the first two words", () => {
    expect(initialsFor("Aurora Westbrook")).toBe("AW");
  });

  test("takes the first two letters of a single word", () => {
    expect(initialsFor("aurora")).toBe("AU");
  });

  test("falls back to a question mark", () => {
    expect(initialsFor("  ")).toBe("?");
  });
});
