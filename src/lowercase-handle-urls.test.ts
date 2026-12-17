import { describe, expect, test } from "bun:test";

import repositoryBySlugOptions from "@/lib/options/repositoryBySlug.options";
import { Route } from "@/routes/_app/@{$workspaceSlug}";

/**
 * Handles are stored lowercase, so `/@Acme` moves permanently (301) to
 * `/@acme`. Repository slugs, refs, and file paths keep their case
 */

type RedirectOptions = { href?: string; statusCode?: number };

/** Where the workspace layout's `beforeLoad` sent `href`, or undefined */
const redirectFor = (href: string): RedirectOptions | undefined => {
  const beforeLoad = Route.options.beforeLoad as unknown as (ctx: {
    location: { href: string };
  }) => void;

  try {
    beforeLoad({ location: { href } });
    return undefined;
  } catch (error) {
    return (error as { options: RedirectOptions }).options;
  }
};

describe("workspace handle addresses", () => {
  test("move a handle with capitals to its lowercase form for good", () => {
    expect(redirectFor("/@Acme?tab=Code#L10")).toEqual(
      expect.objectContaining({ href: "/@acme?tab=Code#L10", statusCode: 301 }),
    );
  });

  test("keep the repository slug, ref, and file path as sent", () => {
    expect(redirectFor("/@ACME/MyRepo/commit/ABC123?path=README.md")).toEqual(
      expect.objectContaining({
        href: "/@acme/MyRepo/commit/ABC123?path=README.md",
        statusCode: 301,
      }),
    );
  });

  test("leave a lowercase handle alone", () => {
    expect(redirectFor("/@acme/MyRepo/commits")).toBeUndefined();
  });

  test("look a repository up by its lowercase handle", () => {
    expect(
      repositoryBySlugOptions({ ownerSlug: "Acme", repoSlug: "MyRepo" })
        .queryKey,
    ).toEqual(
      repositoryBySlugOptions({ ownerSlug: "acme", repoSlug: "MyRepo" })
        .queryKey,
    );
  });
});
