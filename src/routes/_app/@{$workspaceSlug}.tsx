import { createLowercaseRedirect } from "@omnidotdev/providers/seo";
import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/@{$workspaceSlug}")({
  // `/@Acme/Repo` moves to `/@acme/Repo` for good: handles are stored
  // lowercase, while repository slugs, refs, and file paths keep their case
  beforeLoad: createLowercaseRedirect({ redirect }),
  component: WorkspaceLayout,
});

/**
 * Workspace layout. Wraps every route under the workspace handle
 * (`/@{workspaceSlug}/`), including the workspace home, its repositories, and
 * each repository's sub-pages.
 */
function WorkspaceLayout() {
  return <Outlet />;
}
