import { createFileRoute } from "@tanstack/react-router";

import { renderRepoCard } from "@/lib/og/renderRepoCard";
import { repoCardVersion } from "@/lib/og/repoCardVersion";

/**
 * A request carrying the card's current content version never changes: any
 * change to the card gives it a new URL, so it can be cached for good
 */
const CACHE_VERSIONED = "public, max-age=31536000, immutable";

/** An unversioned (or stale-version) card: an hour in browsers, a day at the edge */
const CACHE_UNVERSIONED = "public, max-age=3600, s-maxage=86400";

export const Route = createFileRoute("/api/og/repo/$owner/$repo")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { owner, repo } = params;

        const imageBuffer = await renderRepoCard(owner, repo);
        const requested = new URL(request.url).searchParams.get("v");

        return new Response(imageBuffer as unknown as BodyInit, {
          headers: {
            "Content-Type": "image/png",
            "Cache-Control":
              requested === repoCardVersion(owner, repo)
                ? CACHE_VERSIONED
                : CACHE_UNVERSIONED,
          },
        });
      },
    },
  },
});
