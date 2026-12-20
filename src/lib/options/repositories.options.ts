/**
 * Query options for the repositories a user owns or collaborates on.
 */

import { queryOptions } from "@tanstack/react-query";

import { useRepositoriesQuery } from "@/generated/graphql";
import collaboratorRepositoryIds from "@/lib/util/collaboratorRepositoryIds";

import type { RepositoriesQueryVariables } from "@/generated/graphql";

/**
 * Query options for the repositories a user owns or collaborates on, most
 * recently updated first. The collaborations are read first, by id (see
 * `collaboratorRepositoryIds`)
 */
const repositoriesOptions = (
  variables: Omit<RepositoriesQueryVariables, "collaboratorRepositoryIds">,
) =>
  queryOptions({
    queryKey: ["Repositories", variables] as const,
    queryFn: async () =>
      useRepositoriesQuery.fetcher({
        ...variables,
        collaboratorRepositoryIds: await collaboratorRepositoryIds(
          variables.userId,
        ),
      })(),
  });

export default repositoriesOptions;
