import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { repoCardVersion } from "@/lib/og/repoCardVersion";

const repoCardSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
});

/**
 * Content version for a repository's share card, for its `og:image` URL.
 * Public: the card shows only the slugs already in the page URL
 */
export const getRepoCardVersion = createServerFn({ method: "POST" })
  .validator((data) => repoCardSchema.parse(data))
  .handler(({ data }) => repoCardVersion(data.owner, data.repo));
