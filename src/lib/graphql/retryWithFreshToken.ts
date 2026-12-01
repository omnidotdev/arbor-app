import { isSessionAuthError } from "@/lib/util/graphqlError";

/**
 * Run a request that sends the browser's copy of the access token, and when
 * the API refuses it as unauthenticated, get the session's current token and
 * run the request once more.
 *
 * The browser's copy goes stale when the token expires between refreshes (or
 * is revoked), while the session can still mint a new one. The same token
 * back, or none, means the session itself is no longer valid, so the original
 * error stands and the app's re-authentication path takes over
 * @param request - Sends the request with the token current at call time
 * @param options - The token the first attempt sent, and how to get a fresh one
 * @returns The request's result
 */
export const retryWithFreshToken = async <T>(
  request: () => Promise<T>,
  {
    sentToken,
    refreshToken,
  }: {
    sentToken: string | null;
    refreshToken: () => Promise<string | null>;
  },
): Promise<T> => {
  try {
    return await request();
  } catch (error) {
    if (!isSessionAuthError(error)) throw error;

    const freshToken = await refreshToken();

    if (!freshToken || freshToken === sentToken) throw error;

    return request();
  }
};
