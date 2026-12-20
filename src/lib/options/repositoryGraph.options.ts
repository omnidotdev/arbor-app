/**
 * Query options for the polyrepo graph.
 */

import { queryOptions } from "@tanstack/react-query";

import { useRepositoryGraphQuery } from "@/generated/graphql";
import collaboratorRepositoryIds from "@/lib/util/collaboratorRepositoryIds";

import type { RepositoryGraphQueryVariables } from "@/generated/graphql";

/**
 * Query options for the polyrepo graph: the repositories a user owns,
 * collaborates on, or (with `organizationId`) that belong to the workspace.
 * The collaborations are read first, by id (see `collaboratorRepositoryIds`)
 */
const repositoryGraphOptions = (
  variables: Omit<RepositoryGraphQueryVariables, "collaboratorRepositoryIds">,
) =>
  queryOptions({
    queryKey: ["RepositoryGraph", variables] as const,
    queryFn: async () =>
      useRepositoryGraphQuery.fetcher({
        ...variables,
        collaboratorRepositoryIds: await collaboratorRepositoryIds(
          variables.userId,
        ),
      })(),
  });

export default repositoryGraphOptions;
