import { NotFoundPage } from "@omnidotdev/thornberry/not-found";

import app from "@/lib/config/app.config";

/**
 * 404 not found. Renders the shared Omni `<NotFoundPage>` (in-shell,
 * theme-aware, prominent "404"), branded with Arbor's wordmark and the synced
 * catalog mark (`bun brand:sync`), the same asset the header shows. Home points
 * at the app root.
 */
const NotFound = () => (
  <NotFoundPage
    appName={app.name}
    appLogo={
      <img src="/brand/mark.svg" alt="" aria-hidden className="size-6" />
    }
  />
);

export default NotFound;
