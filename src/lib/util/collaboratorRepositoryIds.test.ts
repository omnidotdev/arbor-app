import { describe, expect, test } from "bun:test";

import collaboratorRepositoryIds from "./collaboratorRepositoryIds";

import type {
  RepositoryCollaborationsQuery,
  RepositoryCollaborationsQueryVariables,
} from "@/generated/graphql";

const pages: Record<string, RepositoryCollaborationsQuery> = {
  first: {
    repositoryCollaborators: {
      nodes: [{ repositoryId: "repo-1" }, { repositoryId: "repo-2" }],
      pageInfo: { hasNextPage: true, endCursor: "cursor-1" },
    },
  },
  "cursor-1": {
    repositoryCollaborators: {
      nodes: [{ repositoryId: "repo-3" }],
      pageInfo: { hasNextPage: false, endCursor: "cursor-2" },
    },
  },
};

describe("collaboratorRepositoryIds", () => {
  test("reads every page of the user's collaborations", async () => {
    const calls: RepositoryCollaborationsQueryVariables[] = [];

    const ids = await collaboratorRepositoryIds("user-1", async (variables) => {
      calls.push(variables);
      return pages[variables.after ?? "first"]!;
    });

    expect(ids).toEqual(["repo-1", "repo-2", "repo-3"]);
    expect(calls).toEqual([
      { userId: "user-1", after: undefined },
      { userId: "user-1", after: "cursor-1" },
    ]);
  });

  test("returns no ids for a user with no collaborations", async () => {
    const ids = await collaboratorRepositoryIds("user-2", async () => ({
      repositoryCollaborators: {
        nodes: [],
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    }));

    expect(ids).toEqual([]);
  });
});
