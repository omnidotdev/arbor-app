import { workspacesUrl } from "@omnidotdev/providers/react";
import {
  AvatarFallback,
  AvatarImage,
  AvatarRoot,
} from "@omnidotdev/thornberry/avatar";
import { Badge } from "@omnidotdev/thornberry/badge";
import { Button } from "@omnidotdev/thornberry/button";
import { Input } from "@omnidotdev/thornberry/input";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { Building2, Plus, RefreshCw, Search, Users } from "lucide-react";
import { useState } from "react";

import signIn from "@/lib/auth/signIn";
import useHubLoginHint from "@/lib/auth/useHubLoginHint";
import { ACCOUNT_URL } from "@/lib/config/env.config";
import { fetchFreshSession, signOutLocal } from "@/server/functions/auth";

export const Route = createFileRoute("/_app/workspaces/")({
  // Re-hydrate organizations live (bypassing the display cache) so a workspace
  // just created in the account portal shows on arrival, rather than waiting
  // out getAuth's org cache TTL. Invalidating the route re-runs this.
  loader: async () => {
    const { session, authDegraded } = await fetchFreshSession();
    return { organizations: session?.organizations ?? [], authDegraded };
  },
  component: WorkspacesPage,
});

/** Space out camelCase/snake_case values so CSS `capitalize` renders each word. */
const humanizeLabel = (value: string): string =>
  value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Workspaces list page.
 *
 * Lists the workspaces the user belongs to. Workspace creation and management
 * is funneled to the account hub (account.omni.dev/workspaces), the single
 * ecosystem surface that owns it, so this page lists and links out rather than
 * embedding its own creation flow.
 */
function WorkspacesPage() {
  const router = useRouter();
  const { organizations: workspaces, authDegraded } = Route.useLoaderData();

  const [searchQuery, setSearchQuery] = useState("");
  const loginHint = useHubLoginHint();

  // Workspace membership lifecycle lives on the account hub workspaces console;
  // returns "" when the hub URL is unconfigured, so the manageUrl guards below
  // degrade to no link rather than a dead one
  const manageUrl = workspacesUrl(ACCOUNT_URL, { loginHint });

  // The account hub owns workspace creation; link out to it. Rendered only when
  // the hub URL is configured (optional env), so a missing config degrades to
  // no button rather than a dead link.
  const newWorkspaceHref = workspacesUrl(ACCOUNT_URL, { loginHint });
  const NewWorkspaceLink = newWorkspaceHref
    ? () => (
        <Button asChild>
          <a href={newWorkspaceHref}>
            <Plus className="size-4" />
            New workspace
          </a>
        </Button>
      )
    : () => null;

  const filtered = workspaces.filter((workspace) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      workspace.name.toLowerCase().includes(query) ||
      workspace.slug.toLowerCase().includes(query)
    );
  });

  return (
    <div className="container mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6 space-y-4">
        <div>
          <h1 className="font-bold text-3xl tracking-tight">Workspaces</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Workspaces are part of your Omni account. Membership is managed in
            your Omni workspace settings.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Find a workspace..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label="Refresh workspaces"
            title="Refresh workspaces"
            onClick={() => router.invalidate()}
          >
            <RefreshCw className="size-4" />
          </Button>
          {manageUrl && (
            <Button asChild variant="outline">
              <a href={manageUrl} target="_blank" rel="noopener noreferrer">
                Manage workspaces
              </a>
            </Button>
          )}
          {workspaces.length >= 1 && <NewWorkspaceLink />}
        </div>
      </div>

      {workspaces.length === 0 && authDegraded ? (
        <div className="rounded-lg border bg-card p-8 text-center">
          <Users className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 font-semibold text-lg">Your session expired</h3>
          <p className="mt-2 text-muted-foreground text-sm">
            We could not refresh your session, so your workspaces could not be
            loaded. Sign in again to restore access.
          </p>
          <div className="mt-4 flex items-center justify-center">
            <Button
              onClick={async () => {
                // The better-auth session is still valid (only the OAuth
                // refresh token is dead), so signing in with an active session
                // just bounces back to the callback without re-authorizing.
                // Clear the local session (and auth cache) first so the OAuth
                // redirect actually fires and mints a fresh token family.
                try {
                  await signOutLocal();
                } catch {
                  // Proceed with re-auth even if local sign-out fails.
                }
                await signIn({ redirectUrl: "/workspaces" });
              }}
            >
              Sign in again
            </Button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border bg-card p-8 text-center">
          <Building2 className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 font-semibold text-lg">
            {workspaces.length === 0
              ? "No workspaces yet"
              : "No matching workspaces"}
          </h3>
          <p className="mt-2 text-muted-foreground text-sm">
            {workspaces.length === 0
              ? "Create a workspace to get started, or join one from your Omni workspace settings to collaborate with your team."
              : "Try a different search."}
          </p>
          {workspaces.length === 0 && (
            <div className="mt-4 flex items-center justify-center gap-2">
              <NewWorkspaceLink />
              {manageUrl && (
                <Button asChild variant="outline">
                  <a href={manageUrl} target="_blank" rel="noopener noreferrer">
                    Go to Omni
                  </a>
                </Button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((workspace) => {
            const slug = workspace.slug || workspace.id;
            const initial =
              workspace.name.trim().charAt(0).toUpperCase() || "?";

            return (
              <Link
                key={workspace.id}
                to="/@{$workspaceSlug}"
                params={{ workspaceSlug: slug }}
                className="group flex h-full flex-col rounded-lg border border-glow-hover bg-card p-4 transition"
              >
                <div className="flex flex-1 gap-4">
                  <AvatarRoot size="lg" className="shrink-0 rounded-xl border">
                    {workspace.logo ? (
                      <AvatarImage src={workspace.logo} alt="" />
                    ) : null}
                    <AvatarFallback className="rounded-xl bg-primary-500/10 font-semibold text-lg text-primary-600 dark:text-primary-400">
                      {initial}
                    </AvatarFallback>
                  </AvatarRoot>

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-semibold text-lg group-hover:underline">
                        {workspace.name}
                      </span>
                      <Badge className="border-primary-500/20 bg-primary-500/10 text-primary-600 text-xs capitalize dark:text-primary-400">
                        {humanizeLabel(workspace.type)}
                      </Badge>
                    </div>
                    <p className="truncate text-muted-foreground text-sm">
                      {workspace.slug}
                    </p>
                    {workspace.teams?.length > 0 && (
                      <div className="mt-auto flex items-center gap-1 pt-1 text-muted-foreground text-xs">
                        <Users className="size-3.5" />
                        {workspace.teams.length}{" "}
                        {workspace.teams.length === 1 ? "team" : "teams"}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
