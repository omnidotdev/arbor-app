import { ConfirmDialog } from "@omnidotdev/thornberry/confirm-dialog";
import { useState } from "react";

import { Button } from "@/components/ui/button";

/** The grant fields the list shows */
export interface ConnectedProductGrant {
  rowId: string;
  productName: string;
  refPatterns: string[];
  landWhenChecksPass: boolean;
}

/**
 * A grant's branch patterns as branch names a person reads, e.g.
 * `refs/heads/halcyon/**` as `halcyon/...`
 */
export const productBranchNames = (refPatterns: string[]): string =>
  refPatterns
    .map((pattern) =>
      pattern.replace(/^refs\/heads\//, "").replace(/\/\*\*?$/, "/..."),
    )
    .join(", ");

/** What a connected product may do in the repository, in one sentence */
export const connectedProductAbilities = (
  grant: Pick<ConnectedProductGrant, "refPatterns" | "landWhenChecksPass">,
): string => {
  const branches = productBranchNames(grant.refPatterns);

  return grant.landWhenChecksPass
    ? `Push branches named ${branches}, open pull requests, and merge them when every required check passes.`
    : `Push branches named ${branches} and open pull requests. A person merges them.`;
};

interface ConnectedProductsListProps {
  grants: ConnectedProductGrant[];
  onRevoke: (grantId: string) => void;
  isRevoking?: boolean;
  /** Error from a failed attempt, shown so the user can retry */
  error?: string | null;
  /** Called when the confirmation opens, so a stale error can be cleared */
  onConfirmOpen?: () => void;
}

/**
 * The products connected to a repository, each with what it may do and a
 * Remove action behind a confirmation
 */
export function ConnectedProductsList({
  grants,
  onRevoke,
  isRevoking,
  error,
  onConfirmOpen,
}: ConnectedProductsListProps) {
  const [grantToRemove, setGrantToRemove] =
    useState<ConnectedProductGrant | null>(null);
  // Closes by itself once the removed grant drops out of the list
  const confirming =
    grantToRemove !== null &&
    grants.some((grant) => grant.rowId === grantToRemove.rowId);

  return (
    <>
      <ul className="divide-y rounded-md border">
        {grants.map((grant) => (
          <li
            key={grant.rowId}
            className="flex items-start justify-between gap-4 px-4 py-3"
          >
            <div className="space-y-1">
              <p className="font-medium">{grant.productName}</p>
              <p className="text-muted-foreground text-sm">
                {connectedProductAbilities(grant)}
              </p>
              <p className="text-muted-foreground text-xs">
                {grant.landWhenChecksPass
                  ? "Merging: on, once every required check passes"
                  : "Merging: off"}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={isRevoking}
              onClick={() => {
                onConfirmOpen?.();
                setGrantToRemove(grant);
              }}
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={confirming}
        onOpenChange={(open) => {
          if (!open) setGrantToRemove(null);
        }}
        title={`Remove ${grantToRemove?.productName ?? ""} from this repository?`}
        description="It can no longer open or merge pull requests here."
        confirmLabel="Remove"
        pendingLabel="Removing..."
        onConfirm={() => {
          if (grantToRemove) onRevoke(grantToRemove.rowId);
        }}
        isPending={isRevoking}
        error={error}
      />
    </>
  );
}
