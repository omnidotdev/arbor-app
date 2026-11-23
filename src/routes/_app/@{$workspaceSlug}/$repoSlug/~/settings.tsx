import { Button } from "@omnidotdev/thornberry/button";
import { ConfirmDialog } from "@omnidotdev/thornberry/confirm-dialog";
import { Input } from "@omnidotdev/thornberry/input";
import { NativeSelect } from "@omnidotdev/thornberry/native-select";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  GitBranch,
  GitCommit,
  GitFork,
  GitPullRequest,
  Globe,
  Layers,
  ListChecks,
  Lock,
  Network,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  ConnectedProducts,
  DeleteRepositoryDialog,
  TransferRepositoryDialog,
} from "@/components/repository";
import {
  Visibility,
  useBranchProtectionRulesQuery,
  useCreateBranchProtectionRuleMutation,
  useDeleteBranchProtectionRuleMutation,
  useDeleteRepositoryMutation,
  useDiscoverDependenciesMutation,
  useRenameRepositoryMutation,
  useSetRepositoryVisibilityMutation,
  useTransferRepositoryMutation,
  useUpdateRepositoryMutation,
} from "@/generated/graphql";
import { API_BASE_URL } from "@/lib/config/env.config";
import { getCurrentAuthHeaders } from "@/lib/graphql/graphqlClientFactory";
import repositoryBySlugOptions from "@/lib/options/repositoryBySlug.options";
import generateSlug from "@/lib/util/generateSlug";
import { getRepositoryAccess } from "@/lib/util/repositoryAccess";
import { transferTargets } from "@/lib/util/transferTargets";

import type { RepositoryPatch } from "@/generated/graphql";

export const Route = createFileRoute(
  "/_app/@{$workspaceSlug}/$repoSlug/~/settings",
)({
  component: RepositorySettingsPage,
});

interface Branch {
  name: string;
  sha: string;
  isDefault: boolean;
}

async function fetchBranches(owner: string, repo: string): Promise<Branch[]> {
  const res = await fetch(`${API_BASE_URL}/git/${owner}/${repo}/branches`, {
    credentials: "include",
    headers: getCurrentAuthHeaders(),
  });

  if (!res.ok) {
    if (res.status === 404) return [];
    throw new Error("Failed to fetch branches");
  }

  return res.json();
}

function RepositorySettingsPage() {
  const { workspaceSlug: owner, repoSlug: repo } = Route.useParams();
  const { session } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const repositoryQuery = useQuery(
    repositoryBySlugOptions({ ownerSlug: owner, repoSlug: repo }),
  );
  const repository = repositoryQuery.data?.repositories?.nodes?.[0];
  const { canManage, role } = getRepositoryAccess(
    repository,
    session?.user?.rowId,
  );

  // Git storage is keyed by the owning user's username, not the @workspace slug
  const gitOwner = repository?.owner?.username;
  const branchesQuery = useQuery({
    queryKey: ["branches", gitOwner, repo],
    queryFn: () => fetchBranches(gitOwner!, repo),
    enabled: !!gitOwner,
  });
  const branches = branchesQuery.data ?? [];

  // Local form state, prefilled from the repository row (already loaded by the
  // route on a first visit, so the form never renders blank first)
  const [name, setName] = useState(repository?.name ?? "");
  const [slug, setSlug] = useState(repository?.slug ?? "");
  const [description, setDescription] = useState(repository?.description ?? "");
  const [renameError, setRenameError] = useState<string | null>(null);
  const [visibilityError, setVisibilityError] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);

  // Workspaces the repository can move into: the user's others where they are
  // an owner or admin, and only when they may take it out of this one
  const { canMoveOut, targets } = transferTargets({
    organizations: session?.organizations ?? [],
    currentOrganizationId: repository?.organization?.idpOrganizationId ?? null,
    isOwner: !!repository && repository.owner?.rowId === session?.user?.rowId,
  });

  useEffect(() => {
    if (!repository) return;
    setName(repository.name);
    setSlug(repository.slug);
    setDescription(repository.description ?? "");
  }, [repository]);

  const invalidateRepository = () => {
    queryClient.invalidateQueries({
      queryKey: repositoryBySlugOptions({ ownerSlug: owner, repoSlug: repo })
        .queryKey,
    });
  };

  const renameMutation = useMutation({
    mutationKey: useRenameRepositoryMutation.getKey(),
    mutationFn: (input: { rowId: string; newSlug: string; newName: string }) =>
      useRenameRepositoryMutation.fetcher({ input })(),
    onSuccess: (result) => {
      const payload = result.renameRepository;
      if (payload?.error) {
        setRenameError(payload.error);
        return;
      }
      setRenameError(null);
      invalidateRepository();

      // The slug (and thus the URL) may have changed, so navigate to the new
      // settings location using the values the server confirmed
      const updated = payload?.repository;
      if (updated) {
        const nextOwner =
          updated.organization?.slug ??
          updated.organization?.idpOrganizationId ??
          updated.owner?.username ??
          owner;
        navigate({
          to: "/@{$workspaceSlug}/$repoSlug/~/settings",
          params: { workspaceSlug: nextOwner, repoSlug: updated.slug },
        });
      }
    },
    onError: () => {
      // Avoid leaking internal error detail to the UI
      setRenameError("Unable to rename repository. Please try again.");
    },
  });

  // Visibility has its own mutation: making a workspace repository private
  // counts against the workspace's plan, and is the request's only write
  const visibilityMutation = useMutation({
    mutationKey: useSetRepositoryVisibilityMutation.getKey(),
    mutationFn: (visibility: Visibility) => {
      const rowId = repository?.rowId;
      if (!rowId) throw new Error("missing repository");
      return useSetRepositoryVisibilityMutation.fetcher({
        input: { rowId, visibility },
      })();
    },
    onSuccess: (result) => {
      const error = result.setRepositoryVisibility?.error;
      if (error) {
        setVisibilityError(error);
        return;
      }
      setVisibilityError(null);
      invalidateRepository();
    },
    onError: () =>
      setVisibilityError("Unable to change visibility. Please try again."),
  });

  const updateMutation = useMutation({
    mutationKey: useUpdateRepositoryMutation.getKey(),
    mutationFn: (patch: RepositoryPatch) => {
      const rowId = repository?.rowId;
      if (!rowId) throw new Error("missing repository");
      return useUpdateRepositoryMutation.fetcher({ input: { rowId, patch } })();
    },
    onSuccess: invalidateRepository,
  });

  const deleteMutation = useMutation({
    mutationKey: useDeleteRepositoryMutation.getKey(),
    mutationFn: (rowId: string) =>
      useDeleteRepositoryMutation.fetcher({ input: { rowId } })(),
    onSuccess: () => {
      setShowDeleteDialog(false);
      navigate({ to: "/repositories" });
    },
    onError: () =>
      setDeleteError("Unable to delete repository. Please try again."),
  });

  const transferMutation = useMutation({
    mutationKey: useTransferRepositoryMutation.getKey(),
    mutationFn: (toIdpOrganizationId: string) =>
      useTransferRepositoryMutation.fetcher({
        input: { rowId: repository!.rowId, toIdpOrganizationId },
      })(),
    onSuccess: (result) => {
      const moved = result.transferRepository;
      if (!moved || moved.error) {
        setTransferError(
          moved?.error ?? "The repository couldn't be moved. Please try again.",
        );
        return;
      }
      setShowTransferDialog(false);
      navigate({
        to: "/@{$workspaceSlug}/$repoSlug/~/settings",
        params: {
          workspaceSlug: moved.organizationSlug ?? moved.ownerUsername ?? owner,
          repoSlug: moved.slug ?? repo,
        },
      });
    },
    onError: () =>
      setTransferError("The repository couldn't be moved. Please try again."),
  });

  const [discoverMessage, setDiscoverMessage] = useState<string | null>(null);
  const discoverMutation = useMutation({
    mutationKey: useDiscoverDependenciesMutation.getKey(),
    mutationFn: (repositoryId: string) =>
      useDiscoverDependenciesMutation.fetcher({
        input: { repositoryId },
      })(),
    onSuccess: (result) => {
      const payload = result.discoverDependencies;
      if (payload?.error) {
        setDiscoverMessage(payload.error);
        return;
      }
      const internal = payload?.internalDependencies ?? 0;
      const external = payload?.externalDependencies ?? 0;
      setDiscoverMessage(
        `Detected ${internal} internal ${internal === 1 ? "dependency" : "dependencies"} and ${external} external ${external === 1 ? "package" : "packages"}.`,
      );
      invalidateRepository();
    },
    onError: () =>
      setDiscoverMessage("Could not scan dependencies. Please try again."),
  });

  // Branch protection: a per-branch merge policy (required approvals / checks),
  // enforced server-side at the merge queue. Admin-gated, so only shown here
  const repositoryId = repository?.rowId;
  const rulesQuery = useBranchProtectionRulesQuery(
    { repositoryId: repositoryId ?? "" },
    { enabled: !!repositoryId },
  );
  const rules = rulesQuery.data?.branchProtectionRules?.nodes ?? [];

  const [newPattern, setNewPattern] = useState("");
  const [newApprovals, setNewApprovals] = useState(1);
  const [newRequireChecks, setNewRequireChecks] = useState(true);
  const [bpError, setBpError] = useState<string | null>(null);

  const invalidateRules = () =>
    queryClient.invalidateQueries({
      queryKey: useBranchProtectionRulesQuery.getKey({
        repositoryId: repositoryId ?? "",
      }),
    });

  const createRuleMutation = useMutation({
    mutationKey: useCreateBranchProtectionRuleMutation.getKey(),
    mutationFn: (input: {
      repositoryId: string;
      refPattern: string;
      requiredApprovals: number;
      requirePassingChecks: boolean;
    }) => useCreateBranchProtectionRuleMutation.fetcher({ input })(),
    onSuccess: () => {
      invalidateRules();
      setNewPattern("");
      setNewApprovals(1);
      setNewRequireChecks(true);
      setBpError(null);
    },
    onError: () => setBpError("Unable to add rule. Please try again."),
  });

  // The rule awaiting removal confirmation; nothing is removed until confirmed
  const [ruleToRemove, setRuleToRemove] = useState<{
    rowId: string;
    refPattern: string;
  } | null>(null);
  const [removeRuleError, setRemoveRuleError] = useState<string | null>(null);

  const deleteRuleMutation = useMutation({
    mutationKey: useDeleteBranchProtectionRuleMutation.getKey(),
    mutationFn: (rowId: string) =>
      useDeleteBranchProtectionRuleMutation.fetcher({ rowId })(),
    onSuccess: () => {
      invalidateRules();
      setRuleToRemove(null);
    },
    onError: () =>
      setRemoveRuleError("Unable to remove rule. Please try again."),
  });

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repositoryId || !newPattern) return;
    createRuleMutation.mutate({
      repositoryId,
      refPattern: newPattern,
      requiredApprovals: newApprovals,
      requirePassingChecks: newRequireChecks,
    });
  };

  const handleRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repository) return;
    renameMutation.mutate({
      rowId: repository.rowId,
      newSlug: slug,
      newName: name,
    });
  };

  const handleSaveDescription = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({ description: description || null });
  };

  const setVisibility = (visibility: "public" | "private") => {
    if (repository?.visibility === visibility) return;
    visibilityMutation.mutate(
      visibility === "public" ? Visibility.Public : Visibility.Private,
    );
  };

  const setDefaultBranch = (defaultBranch: string) => {
    if (!defaultBranch || repository?.defaultBranch === defaultBranch) return;
    // updateRepository carries the new default branch; the server syncs the
    // bare repo's on-disk git HEAD to it via a side effect on that mutation
    // (arbor-api RepositoryDefaultBranchPlugin)
    updateMutation.mutate({ defaultBranch });
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-6 sm:px-6">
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
          search={{ ref: repository?.defaultBranch ?? "master" }}
          className="flex items-center gap-2 border-transparent border-b-2 px-1 pb-3 text-muted-foreground text-sm hover:text-foreground"
        >
          <GitCommit className="h-4 w-4" />
          Commits
        </Link>
        <Link
          to="/@{$workspaceSlug}/$repoSlug/branches"
          params={{ workspaceSlug: owner, repoSlug: repo }}
          className="flex items-center gap-2 border-transparent border-b-2 px-1 pb-3 text-muted-foreground text-sm hover:text-foreground"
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
        <span className="flex items-center gap-2 border-primary border-b-2 px-1 pb-3 font-medium text-sm">
          <Settings className="h-4 w-4" />
          Settings
        </span>
      </div>

      {repositoryQuery.isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading settings...</div>
        </div>
      ) : !repository ? (
        <div className="rounded-lg border p-8 text-center">
          <h2 className="font-semibold text-xl">Repository not found</h2>
          <p className="mt-2 text-muted-foreground text-sm">
            This repository does not exist or is no longer available.
          </p>
        </div>
      ) : !canManage ? (
        // Default to hidden: management surface is only shown to owners/admins
        <div className="rounded-lg border p-8 text-center">
          <Lock className="mx-auto h-12 w-12 text-muted-foreground" />
          <h2 className="mt-4 font-semibold text-xl">Restricted</h2>
          <p className="mt-2 text-muted-foreground text-sm">
            Only repository owners and admins can manage these settings.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Access indicator so the limited visibility is explicit */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 font-medium text-primary text-xs capitalize">
              <ShieldCheck className="h-3.5 w-3.5" />
              {role ?? "Admin"}
            </span>
            <span className="text-muted-foreground text-sm">
              These settings are only visible to owners and admins.
            </span>
          </div>

          {/* General */}
          <section className="space-y-4 rounded-lg border p-6">
            <h2 className="font-semibold text-lg">General</h2>

            <form onSubmit={handleRename} className="space-y-4">
              <div>
                <label
                  htmlFor="repo-name"
                  className="mb-1.5 block font-medium text-sm"
                >
                  Repository name
                </label>
                <Input
                  id="repo-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    // keep the slug in step with the name until edited directly
                    setSlug(generateSlug(e.target.value));
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="repo-slug"
                  className="mb-1.5 block font-medium text-sm"
                >
                  Slug
                </label>
                <Input
                  id="repo-slug"
                  value={slug}
                  onChange={(e) => setSlug(generateSlug(e.target.value))}
                />
                <p className="mt-1 text-muted-foreground text-xs">
                  Used in the repository URL. Changing it moves the on-disk
                  storage.
                </p>
              </div>

              {renameError && (
                <p className="text-destructive text-sm">{renameError}</p>
              )}

              <Button
                type="submit"
                disabled={
                  renameMutation.isPending ||
                  !slug ||
                  !name ||
                  (name === repository.name && slug === repository.slug)
                }
              >
                {renameMutation.isPending ? "Saving..." : "Save name and slug"}
              </Button>
            </form>

            <form
              onSubmit={handleSaveDescription}
              className="space-y-4 border-t pt-4"
            >
              <div>
                <label
                  htmlFor="repo-description"
                  className="mb-1.5 block font-medium text-sm"
                >
                  Description
                </label>
                <textarea
                  id="repo-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="A short description of this repository"
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                disabled={
                  updateMutation.isPending ||
                  description === (repository.description ?? "")
                }
              >
                Save description
              </Button>
            </form>
          </section>

          {/* Visibility */}
          <section className="space-y-4 rounded-lg border p-6">
            <div>
              <h2 className="font-semibold text-lg">Visibility</h2>
              <p className="text-muted-foreground text-sm">
                Control who can see this repository.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant={
                  repository.visibility === "public" ? "solid" : "outline"
                }
                size="sm"
                disabled={visibilityMutation.isPending}
                onClick={() => setVisibility("public")}
              >
                <Globe className="mr-2 h-4 w-4" />
                Public
              </Button>
              <Button
                variant={
                  repository.visibility === "private" ? "solid" : "outline"
                }
                size="sm"
                disabled={visibilityMutation.isPending}
                onClick={() => setVisibility("private")}
              >
                <Lock className="mr-2 h-4 w-4" />
                Private
              </Button>
            </div>
            {visibilityError && (
              <p className="text-destructive text-sm">{visibilityError}</p>
            )}
          </section>

          {/* Default branch */}
          <section className="space-y-4 rounded-lg border p-6">
            <div>
              <h2 className="font-semibold text-lg">Default branch</h2>
              <p className="text-muted-foreground text-sm">
                The branch shown by default and targeted by new pull requests.
              </p>
            </div>
            <NativeSelect
              value={repository.defaultBranch ?? ""}
              disabled={updateMutation.isPending || branches.length === 0}
              onChange={(e) => setDefaultBranch(e.target.value)}
              size="lg"
              className="w-full max-w-xs"
            >
              {/* Keep the stored default selectable even if the ref list has not
                  loaded or no longer contains it */}
              {branches.every((b) => b.name !== repository.defaultBranch) &&
                repository.defaultBranch && (
                  <option value={repository.defaultBranch}>
                    {repository.defaultBranch}
                  </option>
                )}
              {branches.map((branch) => (
                <option key={branch.name} value={branch.name}>
                  {branch.name}
                </option>
              ))}
            </NativeSelect>
          </section>

          {/* Dependencies */}
          <section className="space-y-4 rounded-lg border p-6">
            <div>
              <h2 className="flex items-center gap-2 font-semibold text-lg">
                <Network className="h-5 w-5" />
                Dependencies
              </h2>
              <p className="text-muted-foreground text-sm">
                Scan this repository's package manifests (package.json,
                Cargo.toml, go.mod, requirements.txt) on the default branch to
                detect dependencies. Links to other repositories become graph
                edges; the rest are recorded as external packages. Manually
                added edges are kept.
              </p>
            </div>
            <Button
              variant="outline"
              disabled={discoverMutation.isPending}
              onClick={() => {
                setDiscoverMessage(null);
                discoverMutation.mutate(repository.rowId);
              }}
            >
              <Network className="mr-2 h-4 w-4" />
              {discoverMutation.isPending
                ? "Scanning..."
                : "Detect dependencies"}
            </Button>
            {discoverMessage && (
              <p className="text-muted-foreground text-sm">{discoverMessage}</p>
            )}
          </section>

          {/* Branch protection */}
          <section className="space-y-4 rounded-lg border p-6">
            <div>
              <h2 className="font-semibold text-lg">Branch protection</h2>
              <p className="text-muted-foreground text-sm">
                Require approvals or passing checks before a change may land on
                branches matching a pattern (<code>main</code>,{" "}
                <code>release/*</code>, <code>**</code>). Enforced at the merge
                queue.
              </p>
            </div>

            {rulesQuery.isLoading ? (
              <p className="text-muted-foreground text-sm">
                Loading protection rules...
              </p>
            ) : rules.length > 0 ? (
              <ul className="divide-y rounded-md border">
                {rules.map((rule) => (
                  <li
                    key={rule.rowId}
                    className="flex items-center justify-between gap-4 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <code className="font-medium text-sm">
                        {rule.refPattern}
                      </code>
                      <p className="text-muted-foreground text-xs">
                        {rule.requiredApprovals} approval
                        {rule.requiredApprovals === 1 ? "" : "s"}
                        {rule.requirePassingChecks ? " · checks must pass" : ""}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={deleteRuleMutation.isPending}
                      onClick={() => {
                        setRemoveRuleError(null);
                        setRuleToRemove({
                          rowId: rule.rowId,
                          refPattern: rule.refPattern,
                        });
                      }}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">
                No protection rules. Branches are unprotected.
              </p>
            )}

            <form
              onSubmit={handleAddRule}
              className="flex flex-wrap items-end gap-3 border-t pt-4"
            >
              <div className="min-w-[12rem] flex-1">
                <label
                  htmlFor="bp-pattern"
                  className="mb-1.5 block font-medium text-sm"
                >
                  Branch pattern
                </label>
                <Input
                  id="bp-pattern"
                  value={newPattern}
                  placeholder="main"
                  onChange={(e) => setNewPattern(e.target.value)}
                />
              </div>
              <div className="w-28">
                <label
                  htmlFor="bp-approvals"
                  className="mb-1.5 block font-medium text-sm"
                >
                  Approvals
                </label>
                <Input
                  id="bp-approvals"
                  type="number"
                  min={0}
                  value={newApprovals}
                  onChange={(e) =>
                    setNewApprovals(Math.max(0, Number(e.target.value) || 0))
                  }
                />
              </div>
              <label className="flex items-center gap-2 pb-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={newRequireChecks}
                  onChange={(e) => setNewRequireChecks(e.target.checked)}
                />
                Require checks
              </label>
              <Button
                type="submit"
                disabled={createRuleMutation.isPending || !newPattern}
              >
                {createRuleMutation.isPending ? "Adding..." : "Add rule"}
              </Button>
            </form>

            {bpError && <p className="text-destructive text-sm">{bpError}</p>}
          </section>

          {repositoryId && <ConnectedProducts repositoryId={repositoryId} />}

          {canMoveOut && targets.length > 0 && (
            <section className="space-y-4 rounded-lg border p-6">
              <div>
                <h2 className="font-semibold text-lg">
                  Move to another workspace
                </h2>
                <p className="text-muted-foreground text-sm">
                  Move this repository, with its history and collaborators, to
                  another workspace you own or administer. Its old links and
                  clone URL keep working.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setTransferError(null);
                  setShowTransferDialog(true);
                }}
              >
                Move repository
              </Button>
            </section>
          )}

          {/* Danger zone */}
          <section className="space-y-4 rounded-lg border border-destructive/50 p-6">
            <div>
              <h2 className="font-semibold text-destructive text-lg">
                Danger zone
              </h2>
              <p className="text-muted-foreground text-sm">
                Deleting a repository is permanent and cannot be undone.
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={() => {
                setDeleteError(null);
                setShowDeleteDialog(true);
              }}
            >
              Delete this repository
            </Button>
          </section>
        </div>
      )}

      {repository && showTransferDialog && (
        <TransferRepositoryDialog
          isOpen
          onClose={() => setShowTransferDialog(false)}
          onTransfer={(target) => {
            setTransferError(null);
            transferMutation.mutate(target.id);
          }}
          repositoryName={repository.name}
          currentWorkspace={`@${owner}`}
          targets={targets}
          isTransferring={transferMutation.isPending}
          error={transferError}
        />
      )}

      {repository && (
        <DeleteRepositoryDialog
          isOpen={showDeleteDialog}
          onClose={() => setShowDeleteDialog(false)}
          onDelete={() => deleteMutation.mutate(repository.rowId)}
          repositoryName={repository.name}
          ownerName={owner}
          isDeleting={deleteMutation.isPending}
          error={deleteError}
        />
      )}

      <ConfirmDialog
        open={ruleToRemove !== null}
        onOpenChange={(open) => {
          if (!open) setRuleToRemove(null);
        }}
        title={`Remove protection rule "${ruleToRemove?.refPattern ?? ""}"?`}
        description="Branches matching this pattern will no longer require approvals or passing checks before a change lands. This cannot be undone; you would need to add the rule again."
        confirmLabel="Remove rule"
        pendingLabel="Removing..."
        onConfirm={() => {
          if (ruleToRemove) deleteRuleMutation.mutate(ruleToRemove.rowId);
        }}
        isPending={deleteRuleMutation.isPending}
        error={removeRuleError}
      />
    </div>
  );
}
