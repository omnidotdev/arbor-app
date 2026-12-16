import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Guard for the destructive-action rule: every delete/remove mutation must sit
 * behind a confirm dialog, never a native `confirm()` or a bare click
 */

const SRC = join(import.meta.dir);

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === "generated" ? [] : sourceFiles(path);
    }
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
      ? [path]
      : [];
  });

const files = sourceFiles(SRC).map((path) => ({
  path: path.slice(SRC.length + 1),
  source: readFileSync(path, "utf8"),
}));

// Repository-scoped destructive mutations and the dialog that must gate each
const GATES: Array<[mutation: RegExp, gate: RegExp]> = [
  [/\buseDeleteRepositoryMutation\b/, /<DeleteRepositoryDialog\b/],
  [/\buseDeleteBranchProtectionRuleMutation\b/, /<ConfirmDialog\b/],
  [/\buseRemoveProjectRepositoryMutation\b/, /<ConfirmDialog\b/],
  [/\buseRevokeProductRepositoryGrantMutation\b/, /<ConnectedProductsList\b/],
];

describe("destructive actions", () => {
  test("never use the native confirm() dialog", () => {
    const offenders = files
      .filter(({ source }) => /(?<![\w.])(?:window\.)?confirm\(/.test(source))
      .map(({ path }) => path);

    expect(offenders).toEqual([]);
  });

  test("every repository delete/remove mutation is gated by a confirm dialog", () => {
    const ungated = GATES.flatMap(([mutation, gate]) => {
      const users = files.filter(({ source }) => mutation.test(source));
      // The guard is meaningless if a mutation is renamed out from under it
      expect(users.length).toBeGreaterThan(0);
      return users
        .filter(({ source }) => !gate.test(source))
        .map(({ path }) => `${path}: ${mutation.source}`);
    });

    expect(ungated).toEqual([]);
  });

  test("branch deletes go through a confirm dialog", () => {
    const branches = files.find(({ path }) =>
      path.endsWith("$repoSlug/branches.tsx"),
    );

    expect(branches?.source).toContain("ConfirmDialog");
  });
});
