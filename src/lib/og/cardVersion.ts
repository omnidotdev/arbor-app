import { createHash } from "node:crypto";

/**
 * Content version of a share card: a short hash of everything that decides
 * its pixels (the card's inputs and the renderer's own fingerprint). It goes
 * in the card's URL, so the URL changes exactly when the card does and link
 * previews, which cache by URL, pick up the change
 * @param inputs - The card's resolved inputs.
 * @param renderer - Fingerprint of the rendering code and assets.
 */
export const ogCardVersion = (inputs: unknown, renderer: string): string =>
  createHash("sha256")
    .update(JSON.stringify([renderer, inputs]))
    .digest("hex")
    .slice(0, 12);
