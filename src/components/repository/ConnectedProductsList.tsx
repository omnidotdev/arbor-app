import { Button } from "@omnidotdev/thornberry/button";
import { ConfirmDialog } from "@omnidotdev/thornberry/confirm-dialog";
import { useState } from "react";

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

/** The confirmation shown before a product may merge on its own */
export const landingConfirmation = (productName: string) => ({
  title: `Let ${productName} merge its own pull requests?`,
  description: `${productName} will merge its pull requests into this repository once every required check of that commit passes and the branch's protection rules allow it, without waiting for a person to merge them. You can turn this off at any time.`,
});

interface ConnectedProductsListProps {
  grants: ConnectedProductGrant[];
  onRevoke: (grantId: string) => void;
  isRevoking?: boolean;
  /** Error from a failed attempt, shown so the user can retry */
  error?: string | null;
  /** Called when a confirmation opens, so a stale error can be cleared */
  onConfirmOpen?: () => void;
  /** Turn a product's merging on or off; on only after a confirmation */
  onSetLanding?: (grantId: string, enabled: boolean) => void;
  isSettingLanding?: boolean;
  /** Error from a failed merging change, shown so the user can retry */
  landingError?: string | null;
}

/**
 * The products connected to a repository, each with what it may do, its
 * merging switch (turning it on is confirmed first), and a Remove action
 * behind a confirmation
 */
export function ConnectedProductsList({
  grants,
  onRevoke,
  isRevoking,
  error,
  onConfirmOpen,
  onSetLanding,
  isSettingLanding,
  landingError,
}: ConnectedProductsListProps) {
  const [grantToRemove, setGrantToRemove] =
    useState<ConnectedProductGrant | null>(null);
  // Closes by itself once the removed grant drops out of the list
  const confirming =
    grantToRemove !== null &&
    grants.some((grant) => grant.rowId === grantToRemove.rowId);

  const [grantToLand, setGrantToLand] = useState<ConnectedProductGrant | null>(
    null,
  );
  // Closes by itself once merging is on (or the grant is gone)
  const confirmingLanding =
    grantToLand !== null &&
    grants.some(
      (grant) => grant.rowId === grantToLand.rowId && !grant.landWhenChecksPass,
    );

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
            <div className="flex shrink-0 gap-2">
              {onSetLanding &&
                (grant.landWhenChecksPass ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isSettingLanding}
                    onClick={() => onSetLanding(grant.rowId, false)}
                  >
                    Turn off merging
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isSettingLanding}
                    onClick={() => {
                      onConfirmOpen?.();
                      setGrantToLand(grant);
                    }}
                  >
                    Turn on merging
                  </Button>
                ))}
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
            </div>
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

      <ConfirmDialog
        open={confirmingLanding}
        onOpenChange={(open) => {
          if (!open) setGrantToLand(null);
        }}
        {...landingConfirmation(grantToLand?.productName ?? "")}
        confirmLabel="Turn on merging"
        confirmVariant="solid"
        pendingLabel="Turning on..."
        onConfirm={() => {
          if (grantToLand) onSetLanding?.(grantToLand.rowId, true);
        }}
        isPending={isSettingLanding}
        error={landingError}
      />
    </>
  );
}
