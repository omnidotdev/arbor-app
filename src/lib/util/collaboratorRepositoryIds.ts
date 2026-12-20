import { useRepositoryCollaborationsQuery } from "@/generated/graphql";

import type {
  RepositoryCollaborationsQuery,
  RepositoryCollaborationsQueryVariables,
} from "@/generated/graphql";

type FetchPage = (
  variables: RepositoryCollaborationsQueryVariables,
) => Promise<RepositoryCollaborationsQuery>;

const fetchCollaborations: FetchPage = (variables) =>
  useRepositoryCollaborationsQuery.fetcher(variables)();

/**
 * Ids of every repository a user collaborates on, read page by page.
 *
 * The API refuses filtering repositories through their collaborators (a
 * relation filter skips its read scope), so the ids are read first and the
 * repository queries match them by `rowId`. The collaborators connection is
 * itself scoped to repositories the caller may read
 */
const collaboratorRepositoryIds = async (
  userId: string,
  fetchPage: FetchPage = fetchCollaborations,
): Promise<string[]> => {
  const ids: string[] = [];
  let after: string | null | undefined;

  do {
    const connection = (await fetchPage({ userId, after }))
      .repositoryCollaborators;

    ids.push(...(connection?.nodes ?? []).map((node) => node.repositoryId));
    after = connection?.pageInfo.hasNextPage
      ? connection.pageInfo.endCursor
      : null;
  } while (after);

  return ids;
};

export default collaboratorRepositoryIds;
