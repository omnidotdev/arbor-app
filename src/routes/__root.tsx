import { useSessionRefresh } from "@omnidotdev/providers/react";
import { AppUpdateNotice } from "@omnidotdev/thornberry/app-update";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouteContext,
  useRouterState,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { useEffect } from "react";
import { Toaster } from "sonner";

import CommandPalette from "@/components/CommandPalette";
import {
  DefaultCatchBoundary,
  Footer,
  Header,
  NotFound,
} from "@/components/layout";
import app from "@/lib/config/app.config";
import { isDevEnv } from "@/lib/config/env.config";
import { fetchArborAccess, fetchMaintenanceMode } from "@/lib/flags";
import { refreshClientAccessToken } from "@/lib/graphql/clientTokenRefresh";
import { setAccessToken } from "@/lib/graphql/graphqlClientFactory";
import appCss from "@/lib/styles/globals.css?url";
import createMetaTags from "@/lib/util/createMetaTags";
import ThemeProvider from "@/providers/ThemeProvider";
import { fetchSession } from "@/server/functions/auth";
import { getTheme } from "@/server/functions/theme";

import type { AuthStatus, OrganizationClaim } from "@omnidotdev/providers/auth";
import type { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

interface ExtendedUser {
  id: string;
  email: string;
  name?: string;
  image?: string;
  rowId?: string;
  identityProviderId?: string;
  username?: string;
}

/** The browser-safe session shape returned by `fetchSession` */
export interface ExtendedSession {
  user: ExtendedUser;
  accessToken?: string;
  organizations: OrganizationClaim[];
}

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  session: ExtendedSession | null;
  authDegraded: boolean;
  authStatus?: AuthStatus;
  idpSessionHash?: string;
  isMaintenanceMode: boolean;
  canAccessArbor: boolean;
}>()({
  beforeLoad: async () => {
    const { session, authDegraded, authStatus, idpSessionHash, authBaseUrl } =
      await fetchSession();
    const typedSession = session as ExtendedSession | null;

    // Hand the fresh token to the browser's GraphQL transport before child
    // routes load, so their queries never go out with an expired copy
    if (typeof window !== "undefined")
      setAccessToken(typedSession?.accessToken);

    const { isMaintenanceMode } = await fetchMaintenanceMode({
      data: {
        userId: typedSession?.user?.id,
        email: typedSession?.user?.email,
      },
    });
    const { canAccessArbor } = await fetchArborAccess({
      data: {
        userId: typedSession?.user?.identityProviderId,
        rowId: typedSession?.user?.rowId,
      },
    });

    return {
      session: typedSession,
      authDegraded,
      authStatus,
      idpSessionHash,
      authBaseUrl,
      isMaintenanceMode,
      canAccessArbor,
    };
  },
  loader: () => getTheme(),
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "mobile-web-app-capable", content: "yes" },
      ...createMetaTags(),
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "canonical", href: app.url },
      // Icons come from the synced catalog brand kit (`bun brand:sync`)
      {
        rel: "icon",
        type: "image/svg+xml",
        href: "/brand/mark.svg",
      },
      // .ico fallback for surfaces that don't read SVG favicons (link previews, iMessage)
      { rel: "icon", href: "/brand/favicon.ico", sizes: "any" },
      {
        rel: "apple-touch-icon",
        sizes: "180x180",
        href: "/brand/apple-touch-icon.png",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: app.name,
          url: app.url,
          description: app.description,
        }),
      },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  // Render 404s in-shell: a thrown `notFound()` renders here inside RootDocument
  // (globals + layout), not as a bare unstyled page. Pairs with the router's
  // `defaultNotFoundComponent` for unmatched routes.
  notFoundComponent: () => <NotFound />,
  component: RootComponent,
});

function MaintenancePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-emerald-900 to-emerald-800 p-8 text-white">
      <div className="text-center">
        <div className="mb-6 text-9xl">🌳</div>
        <h1 className="mb-4 font-bold text-4xl">Out on a Limb</h1>
        <p className="max-w-md text-emerald-200 text-lg">
          We're pruning and growing. Arbor will branch back soon.
        </p>
      </div>
    </div>
  );
}

function RootComponent() {
  // Keep the OAuth access token fresh while the user is idle, and hand each
  // refreshed token to the browser's GraphQL transport
  useSessionRefresh(refreshClientAccessToken);

  const { isMaintenanceMode, session } = useRouteContext({ from: "__root__" });

  // Authenticated app routes render their own sidebar shell, so the marketing
  // header only applies to the landing + pricing routes
  const isAppShell = useRouterState({
    select: (state) =>
      state.matches.some((match) => String(match.routeId).startsWith("/_app")),
  });

  // Sync the server-rendered session's access token to the GraphQL client for
  // client-side requests (later navigations set it in `beforeLoad`)
  useEffect(() => {
    setAccessToken(session?.accessToken);
  }, [session?.accessToken]);

  if (isMaintenanceMode) {
    return (
      <RootDocument>
        <MaintenancePage />
      </RootDocument>
    );
  }

  if (isAppShell) {
    return (
      <RootDocument>
        <Outlet />
      </RootDocument>
    );
  }

  return (
    <RootDocument>
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </RootDocument>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  const theme = Route.useLoaderData();

  return (
    <html lang="en" className={theme}>
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col bg-background text-foreground antialiased">
        <ThemeProvider theme={theme}>
          <CommandPalette />
          {children}
        </ThemeProvider>

        <Toaster
          theme={theme === "dark" ? "dark" : "light"}
          position="bottom-right"
          richColors
          closeButton
        />
        {/* Pick up a new deploy in a tab left open across it */}
        <AppUpdateNotice
          product="Arbor"
          build={import.meta.env.VITE_BUILD_ID}
        />

        {/* dev tools (only included in development) */}
        {isDevEnv && (
          <TanStackDevtools
            plugins={[
              {
                name: "Router",
                render: <TanStackRouterDevtoolsPanel />,
                defaultOpen: true,
              },
              {
                name: "Query",
                render: <ReactQueryDevtoolsPanel />,
              },
            ]}
          />
        )}

        <Scripts />
      </body>
    </html>
  );
}
