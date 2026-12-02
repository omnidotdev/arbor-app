import { describe, expect, test } from "bun:test";

import { ogCardVersion } from "./cardVersion";

const inputs = { owner: "omni", repo: "arbor" };

describe("ogCardVersion", () => {
  test("is stable for the same inputs", () => {
    expect(ogCardVersion(inputs, "r1")).toBe(
      ogCardVersion({ ...inputs }, "r1"),
    );
    expect(ogCardVersion(inputs, "r1")).toMatch(/^[0-9a-f]{12}$/);
  });

  test("changes when the card inputs change", () => {
    expect(ogCardVersion({ ...inputs, repo: "trellis" }, "r1")).not.toBe(
      ogCardVersion(inputs, "r1"),
    );
  });

  test("changes when the renderer changes", () => {
    expect(ogCardVersion(inputs, "r2")).not.toBe(ogCardVersion(inputs, "r1"));
  });
});
