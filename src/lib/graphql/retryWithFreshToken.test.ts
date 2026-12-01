import { describe, expect, mock, test } from "bun:test";

import { retryWithFreshToken } from "./retryWithFreshToken";

/** An error shaped like graphql-request's ClientError for a 401 response */
const unauthenticated = () =>
  Object.assign(new Error("Unauthorized field or type"), {
    response: { status: 401, errors: [] },
  });

describe("retryWithFreshToken", () => {
  test("retries once with the session's fresh token after the API refuses a stale one", async () => {
    let token = "stale-token";
    const request = mock(async () => {
      if (token === "stale-token") throw unauthenticated();
      return "data";
    });
    const refreshToken = mock(async () => {
      token = "fresh-token";
      return token;
    });

    expect(
      await retryWithFreshToken(request, {
        sentToken: "stale-token",
        refreshToken,
      }),
    ).toBe("data");
    expect(request).toHaveBeenCalledTimes(2);
    expect(refreshToken).toHaveBeenCalledTimes(1);
  });

  test("surfaces the error when the session hands back the same token", async () => {
    const request = mock(async () => {
      throw unauthenticated();
    });

    await expect(
      retryWithFreshToken(request, {
        sentToken: "revoked-token",
        refreshToken: async () => "revoked-token",
      }),
    ).rejects.toThrow("Unauthorized field or type");
    expect(request).toHaveBeenCalledTimes(1);
  });

  test("surfaces the error when the session has no token", async () => {
    const request = mock(async () => {
      throw unauthenticated();
    });

    await expect(
      retryWithFreshToken(request, {
        sentToken: "stale-token",
        refreshToken: async () => null,
      }),
    ).rejects.toThrow("Unauthorized field or type");
    expect(request).toHaveBeenCalledTimes(1);
  });

  test("does not refresh for an error that is not about the session", async () => {
    const refreshToken = mock(async () => "fresh-token");

    await expect(
      retryWithFreshToken(
        async () => {
          throw new Error("Network down");
        },
        { sentToken: "token", refreshToken },
      ),
    ).rejects.toThrow("Network down");
    expect(refreshToken).not.toHaveBeenCalled();
  });
});
