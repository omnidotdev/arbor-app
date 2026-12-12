import {
  SessionRecoveryNotice,
  useIdentitySync,
} from "@omnidotdev/providers/react";
import { buttonVariants } from "@omnidotdev/thornberry/button";
import { SidebarInset, SidebarProvider } from "@omnidotdev/thornberry/sidebar";
import {
  Outlet,
  createFileRoute,
  redirect,
  useRouter,
} from "@tanstack/react-router";
import { useMemo } from "react";

import AppSidebar from "@/components/layout/AppSidebar";
import { followSignOut, followSwitch } from "@/lib/auth/followIdentity";
import { ensureBetaAccess } from "@/lib/beta/betaAccess";
import app from "@/lib/config/app.config";
import { EventsProvider } from "@/providers/EventsProvider";
import { WorkspaceProvider } from "@/providers/WorkspaceProvider";

// Noop provider for client-side (main @omnidotdev/providers entry requires Node.js)
const eventsProvider = {
  async emit() {
    return {
      eventId: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    };
  },
};

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ context: { session, queryClient }, location }) => {
    // send unauthenticated users to sign in, keeping the page they asked for
    // (an email link, say) to return to afterwards
    if (!session?.user) {
      throw redirect({ to: "/signin", search: { redirect: location.href } });
    }

    // if session exists but `rowId` is missing, the user may exist in the identity provider but not in the database (stale cookie or incomplete signup), so sign out to clear the stale session
    if (!session.user.rowId) {
      const { signOutAndRedirect } = await import("@/server/functions/auth");
      await signOutAndRedirect();
    }

    // Without closed-beta access every gated query fails; redirect to /apply
    // before rendering rather than show a page that cannot load
    await ensureBetaAccess({ queryClient, userId: session.user.id });

    return { session };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const router = useRouter();
  const { session, authStatus, idpSessionHash, authBaseUrl } =
    Route.useRouteContext();

  // Stay signed in as the same account as Omni (follow a switch or sign-out
  // made in another app), and restore a sign-in Omni ended, once across every
  // tab so tabs never race each other's sign-in
  const { recovery, signInAgain } = useIdentitySync({
    authBaseUrl,
    subject: session?.user?.identityProviderId,
    authStatus,
    idpSessionHash,
    onSignedOut: followSignOut,
    onSwitched: followSwitch,
    recheck: () => router.invalidate(),
  });

  // Workspaces come from JWT org claims, not a DB query, so the list always
  // reflects the user's Omni org membership
  const organizations = useMemo(
    () => session?.organizations ?? [],
    [session?.organizations],
  );

  return (
    <EventsProvider provider={eventsProvider}>
      <WorkspaceProvider workspaces={organizations}>
        <SidebarProvider>
          <div className="flex h-dvh w-full">
            <AppSidebar variant="inset" user={session?.user} />

            <SidebarInset className="flex min-h-0 flex-1 flex-col overflow-hidden">
              {/* Mobile top bar showing the app name; the sidebar toggle is rendered by the sidebar itself on mobile */}
              <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3 md:hidden">
                <span className="font-semibold text-sm">{app.name}</span>
              </header>

              <main className="min-h-0 flex-1 overflow-auto">
                {recovery === "idle" ? (
                  <Outlet />
                ) : (
                  // A sign-in that ended shows a short wait while it is
                  // restored, or a "Sign in again" prompt, never empty pages
                  <SessionRecoveryNotice
                    recovery={recovery}
                    onSignIn={signInAgain}
                    className="mx-auto flex flex-col items-center gap-3 px-4 py-24 text-center"
                    titleClassName="text-xl font-semibold"
                    textClassName="text-sm text-muted-foreground"
                    buttonClassName={buttonVariants({ className: "mt-2" })}
                  />
                )}
              </main>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </WorkspaceProvider>
    </EventsProvider>
  );
}
