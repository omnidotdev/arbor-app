import { BASE_URL } from "@/lib/config/env.config";

/**
 * Absolute URL of a repository's share card, for `createMetaTags({ image })`
 * @param owner - Workspace slug that owns the repository.
 * @param repo - Repository slug.
 * @param version - The card's content version (`getRepoCardVersion`), so the
 * URL changes whenever the card does; omitted when it could not be resolved.
 */
const ogImageUrl = (
  owner: string,
  repo: string,
  version?: string | null,
): string => {
  const url = `${BASE_URL}/api/og/repo/${owner}/${repo}`;

  return version ? `${url}?v=${version}` : url;
};

export default ogImageUrl;
