import { setAccessToken } from "@/lib/graphql/graphqlClientFactory";
import { fetchSession } from "@/server/functions/auth";

let inFlight: Promise<string | null> | null = null;

/**
 * Fetch the session's current access token and hand it to the browser's
 * GraphQL transport.
 *
 * Access tokens are short-lived and the browser holds a copy, so it must be
 * replaced as the server session refreshes it: on an interval while the app is
 * open, and right away when a request is refused with the copy it sent. The
 * server refreshes the token (rotating the refresh token in its cookie) when it
 * has expired, so this is also what renews it. Concurrent callers share one
 * request, so a burst of refused queries refreshes once. Resolves to the token
 * now in use, or null when the session has none (signed out, or its refresh
 * failed); a failed request leaves the current token in place
 */
export const refreshClientAccessToken = (): Promise<string | null> => {
  inFlight ??= fetchSession()
    .then(({ session }) => {
      const token = session?.accessToken ?? null;
      setAccessToken(token);
      return token;
    })
    .catch(() => null)
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
};
