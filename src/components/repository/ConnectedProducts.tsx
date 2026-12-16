import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  useRepositoryProductGrantsQuery,
  useRevokeProductRepositoryGrantMutation,
  useSetProductGrantLandingMutation,
} from "@/generated/graphql";
import { ConnectedProductsList } from "./ConnectedProductsList";

interface ConnectedProductsProps {
  repositoryId: string;
}

/**
 * Repository settings section listing the first-party products an
 * administrator connected to the repository. Hidden while there are none;
 * products are connected from the product itself
 */
export function ConnectedProducts({ repositoryId }: ConnectedProductsProps) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [landingError, setLandingError] = useState<string | null>(null);

  const grantsQuery = useRepositoryProductGrantsQuery({ repositoryId });
  const grants = grantsQuery.data?.repositoryProductGrants ?? [];

  const revokeMutation = useMutation({
    mutationKey: useRevokeProductRepositoryGrantMutation.getKey(),
    mutationFn: async (grantId: string) => {
      const result = await useRevokeProductRepositoryGrantMutation.fetcher({
        repositoryId,
        grantId,
      })();
      if (result.revokeProductRepositoryGrant?.error)
        throw new Error("Revoke refused");
      return result;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: useRepositoryProductGrantsQuery.getKey({ repositoryId }),
      }),
    onError: () => setError("Unable to remove the product. Please try again."),
  });

  // Only an administrator's own signed-in session may change this; Arbor
  // refuses it from a product or a token
  const landingMutation = useMutation({
    mutationKey: useSetProductGrantLandingMutation.getKey(),
    mutationFn: async ({
      grantId,
      enabled,
    }: {
      grantId: string;
      enabled: boolean;
    }) => {
      const result = await useSetProductGrantLandingMutation.fetcher({
        repositoryId,
        grantId,
        enabled,
      })();
      if (result.setProductGrantLanding?.error)
        throw new Error("Merging change refused");
      return result;
    },
    onMutate: () => setLandingError(null),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: useRepositoryProductGrantsQuery.getKey({ repositoryId }),
      }),
    onError: () =>
      setLandingError("Unable to change merging. Please try again."),
  });

  if (!grants.length) return null;

  return (
    <section className="space-y-4 rounded-lg border p-6">
      <div>
        <h2 className="font-semibold text-lg">Connected products</h2>
        <p className="text-muted-foreground text-sm">
          Omni products an administrator connected to this repository. Each
          works only on its own branches, through pull requests. A product
          merges its own pull requests only if you turn merging on for it.
        </p>
      </div>
      <ConnectedProductsList
        grants={grants}
        onRevoke={(grantId) => revokeMutation.mutate(grantId)}
        isRevoking={revokeMutation.isPending}
        error={error}
        onConfirmOpen={() => {
          setError(null);
          setLandingError(null);
        }}
        onSetLanding={(grantId, enabled) =>
          landingMutation.mutate({ grantId, enabled })
        }
        isSettingLanding={landingMutation.isPending}
        landingError={landingError}
      />
    </section>
  );
}
