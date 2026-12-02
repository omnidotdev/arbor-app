import { getRepoCardVersion } from "@/server/functions/og";

/**
 * A repository share card's version, for a route loader. Only server renders
 * need it: link-preview crawlers read the server-rendered `og:image`, so
 * client navigations skip the server round trip. Never throws; null leaves
 * the card URL unversioned
 * @param owner - Workspace slug that owns the repository.
 * @param repo - Repository slug.
 */
const loadOgVersion = async (
  owner: string,
  repo: string,
): Promise<string | null> => {
  if (!import.meta.env.SSR) return null;

  try {
    return await getRepoCardVersion({ data: { owner, repo } });
  } catch {
    return null;
  }
};

export default loadOgVersion;
