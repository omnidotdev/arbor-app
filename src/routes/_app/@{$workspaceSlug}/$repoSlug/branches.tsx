import { Button } from "@omnidotdev/thornberry/button";
import { ConfirmDialog } from "@omnidotdev/thornberry/confirm-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  GitBranch,
  GitCommit,
  GitFork,
  GitPullRequest,
  Layers,
  ListChecks,
  Plus,
} from "lucide-react";
import { useState } from "react";

import { BranchList, CreateBranchDialog } from "@/components/repository";
import { API_BASE_URL } from "@/lib/config/env.config";
import { getCurrentAuthHeaders } from "@/lib/graphql/graphqlClientFactory";
import { graphqlFetch } from "@/lib/graphql/graphqlFetch";
import { useGitOwner } from "@/lib/hooks/useGitOwner";

export const Route = createFileRoute(
  "/_app/@{$workspaceSlug}/$repoSlug/branches",
)({
  component: BranchesPage,
});

interface Branch {
  name: string;
  sha: string;
  isDefault: boolean;
}

interface RepositoryWithBranchesResponse {
  repositories: {
    nodes: Array<{
      rowId: string;
      defaultBranch: string;
      refs: {
        nodes: Array<{
          name: string;
          target: {
            oid: string;
          } | null;
        }>;
      };
      defaultBranchRef: {
        name: string;
      } | null;
    }>;
  };
}

interface CreateRefResponse {
  createRef: {
    ref: {
      name: string;
    } | null;
    error: string | null;
  };
}

interface DeleteRefResponse {
  deleteRef: {
    success: boolean;
    error: string | null;
  };
}

const REPOSITORY_WITH_BRANCHES_QUERY = `
  query RepositoryWithBranches($ownerSlug: String!, $repoSlug: String!) {
    repositories(
      filter: {
        slug: { equalTo: $repoSlug }
        or: [
          { owner: { username: { equalTo: $ownerSlug } } }
          { organization: { slug: { equalTo: $ownerSlug } } }
        ]
      }
      first: 1
    ) {
      nodes {
        rowId
        defaultBranch
        refs(refPrefix: "refs/heads/") {
          nodes {
            name
            target {
              ... on Commit {
                oid
              }
            }
          }
        }
        defaultBranchRef {
          name
        }
      }
    }
  }
`;

const CREATE_REF_MUTATION = `
  mutation CreateRef($input: CreateRefInput!) {
    createRef(input: $input) {
      ref {
        name
      }
      error
    }
  }
`;

const DELETE_REF_MUTATION = `
  mutation DeleteRef($input: DeleteRefInput!) {
    deleteRef(input: $input) {
      success
      error
    }
  }
`;

async function fetchBranches(
  owner: string,
  repo: string,
): Promise<{
  branches: Branch[];
  repositoryId: string | null;
}> {
  // Fetch branches from REST API
  const branchesRes = await fetch(
    `${API_BASE_URL}/git/${owner}/${repo}/branches`,
    { credentials: "include", headers: getCurrentAuthHeaders() },
  );

  if (!branchesRes.ok) {
    if (branchesRes.status === 404) return { branches: [], repositoryId: null };
    throw new Error("Failed to fetch branches");
  }

  const branches: Branch[] = await branchesRes.json();

  // Fetch repository ID from GraphQL for mutations
  let repositoryId: string | null = null;
  try {
    const data = await graphqlFetch<
      RepositoryWithBranchesResponse,
      { ownerSlug: string; repoSlug: string }
    >(REPOSITORY_WITH_BRANCHES_QUERY, { ownerSlug: owner, repoSlug: repo })();
    repositoryId = data.repositories.nodes[0]?.rowId ?? null;
  } catch {
    // GraphQL may fail if not authenticated, but branches still work
  }

  return { branches, repositoryId };
}

async function createBranch(
  repositoryId: string,
  name: string,
  sourceBranch: string,
): Promise<void> {
  const data = await graphqlFetch<
    CreateRefResponse,
    { input: { repositoryId: string; name: string; oid: string } }
  >(CREATE_REF_MUTATION, {
    input: {
      repositoryId,
      name: `refs/heads/${name}`,
      oid: sourceBranch,
    },
  })();

  if (data.createRef.error) {
    throw new Error(data.createRef.error);
  }
}

async function deleteBranch(repositoryId: string, name: string): Promise<void> {
  const data = await graphqlFetch<
    DeleteRefResponse,
    { input: { repositoryId: string; name: string } }
  >(DELETE_REF_MUTATION, {
    input: {
      repositoryId,
      name: `refs/heads/${name}`,
    },
  })();

  if (data.deleteRef.error) {
    throw new Error(data.deleteRef.error);
  }
}

function BranchesPage() {
  const { workspaceSlug: owner, repoSlug: repo } = Route.useParams();
  const queryClient = useQueryClient();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [deletingBranch, setDeletingBranch] = useState<string | undefined>();
  // The branch awaiting delete confirmation; nothing is deleted until confirmed
  const [branchToDelete, setBranchToDelete] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Git storage is keyed by the owning user's username, not the @workspace slug
  const gitOwner = useGitOwner(owner, repo);

  // Fetch branches (use different key from main repo page to avoid cache conflict)
  const branchesQuery = useQuery({
    queryKey: ["branches-with-repo-id", gitOwner, repo],
    queryFn: () => fetchBranches(gitOwner!, repo),
    enabled: !!gitOwner,
  });

  const { branches = [], repositoryId } = branchesQuery.data ?? {};
  const defaultBranch =
    branches.find((b) => b.isDefault)?.name ?? branches[0]?.name ?? "master";

  // Create branch mutation
  const createMutation = useMutation({
    mutationFn: ({
      name,
      sourceBranch,
    }: {
      name: string;
      sourceBranch: string;
    }) => {
      if (!repositoryId) throw new Error("Repository not found");
      // Find the SHA of the source branch
      const source = branches.find((b) => b.name === sourceBranch);
      if (!source) throw new Error("Source branch not found");
      return createBranch(repositoryId, name, source.sha);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["branches-with-repo-id", gitOwner, repo],
      });
      queryClient.invalidateQueries({ queryKey: ["branches", gitOwner, repo] });
      setShowCreateDialog(false);
    },
  });

  // Delete branch mutation
  const deleteMutation = useMutation({
    mutationFn: (name: string) => {
      if (!repositoryId) throw new Error("Repository not found");
      return deleteBranch(repositoryId, name);
    },
    onMutate: (name) => {
      setDeletingBranch(name);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["branches-with-repo-id", gitOwner, repo],
      });
      queryClient.invalidateQueries({ queryKey: ["branches", gitOwner, repo] });
      setBranchToDelete(null);
    },
    onError: () =>
      setDeleteError("Could not delete that branch. Please try again."),
    onSettled: () => {
      setDeletingBranch(undefined);
    },
  });

  const handleCreate = (name: string, sourceBranch: string) => {
    createMutation.mutate({ name, sourceBranch });
  };

  const handleDelete = (name: string) => {
    setDeleteError(null);
    setBranchToDelete(name);
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-bold text-2xl">
          <Link
            to="/repositories"
            search={{ owner }}
            className="text-primary-600 hover:underline dark:text-primary-400"
          >
            {owner}
          </Link>
          <span className="mx-2 text-muted-foreground">/</span>
          <Link
            to="/@{$workspaceSlug}/$repoSlug"
            params={{ workspaceSlug: owner, repoSlug: repo }}
            className="hover:underline"
          >
            {repo}
          </Link>
        </h1>
      </div>

      {/* Navigation tabs */}
      <div className="mb-6 flex gap-6 overflow-x-auto border-b [&>*]:shrink-0">
        <Link
          to="/@{$workspaceSlug}/$repoSlug"
          params={{ workspaceSlug: owner, repoSlug: repo }}
          className="flex items-center gap-2 border-transparent border-b-2 px-1 pb-3 text-muted-foreground text-sm hover:text-foreground"
        >
          <GitBranch className="h-4 w-4" />
          Code
        </Link>
        <Link
          to="/@{$workspaceSlug}/$repoSlug/commits"
          params={{ workspaceSlug: owner, repoSlug: repo }}
          search={{ ref: defaultBranch }}
          className="flex items-center gap-2 border-transparent border-b-2 px-1 pb-3 text-muted-foreground text-sm hover:text-foreground"
        >
          <GitCommit className="h-4 w-4" />
          Commits
        </Link>
        <Link
          to="/@{$workspaceSlug}/$repoSlug/branches"
          params={{ workspaceSlug: owner, repoSlug: repo }}
          className="flex items-center gap-2 border-primary border-b-2 px-1 pb-3 font-medium text-sm"
        >
          <GitFork className="h-4 w-4" />
          Branches
        </Link>
        <Link
          to="/@{$workspaceSlug}/$repoSlug/pulls"
          params={{ workspaceSlug: owner, repoSlug: repo }}
          className="flex items-center gap-2 border-transparent border-b-2 px-1 pb-3 text-muted-foreground text-sm hover:text-foreground"
        >
          <GitPullRequest className="h-4 w-4" />
          Pull Requests
        </Link>
        <Link
          to="/@{$workspaceSlug}/$repoSlug/stacks"
          params={{ workspaceSlug: owner, repoSlug: repo }}
          className="flex items-center gap-2 border-transparent border-b-2 px-1 pb-3 text-muted-foreground text-sm hover:text-foreground"
        >
          <Layers className="h-4 w-4" />
          Stacks
        </Link>
        <Link
          to="/@{$workspaceSlug}/$repoSlug/merge-queue"
          params={{ workspaceSlug: owner, repoSlug: repo }}
          className="flex items-center gap-2 border-transparent border-b-2 px-1 pb-3 text-muted-foreground text-sm hover:text-foreground"
        >
          <ListChecks className="h-4 w-4" />
          Merge queue
        </Link>
      </div>

      {/* Branch management header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-lg">Branches ({branches.length})</h2>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New branch
        </Button>
      </div>

      {/* Branch list */}
      <BranchList
        branches={branches}
        isLoading={branchesQuery.isLoading}
        onDelete={handleDelete}
        isDeleting={deletingBranch}
      />

      {/* Create branch dialog */}
      <CreateBranchDialog
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onCreate={handleCreate}
        branches={branches}
        isCreating={createMutation.isPending}
      />

      <ConfirmDialog
        open={branchToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setBranchToDelete(null);
        }}
        title={`Delete branch "${branchToDelete ?? ""}"?`}
        description={`This permanently deletes the branch from ${owner}/${repo}. This cannot be undone.`}
        confirmLabel="Delete branch"
        pendingLabel="Deleting..."
        onConfirm={() => {
          if (branchToDelete) deleteMutation.mutate(branchToDelete);
        }}
        isPending={deleteMutation.isPending}
        error={deleteError}
      />
    </div>
  );
}
