import { ogCardVersion } from "./cardVersion";
import { OG_RENDERER_FINGERPRINT } from "./rendererFingerprint";

/**
 * Content version of a repository card, which renders only its owner and
 * repository slugs
 * @param owner - Workspace slug that owns the repository.
 * @param repo - Repository slug.
 */
export const repoCardVersion = (owner: string, repo: string): string =>
  ogCardVersion({ owner, repo }, OG_RENDERER_FINGERPRINT);
