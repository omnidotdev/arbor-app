import { ConfirmDialog } from "@omnidotdev/thornberry/confirm-dialog";

interface DeleteRepositoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onDelete: () => void;
  repositoryName: string;
  ownerName: string;
  isDeleting?: boolean;
  /** Error from a failed attempt, shown so the user can retry */
  error?: string | null;
}

/**
 * Confirm deleting a repository. The user must type the full `owner/name`
 * before the destructive action can fire, and the dialog cannot be dismissed
 * while the delete is in flight
 */
export function DeleteRepositoryDialog({
  isOpen,
  onClose,
  onDelete,
  repositoryName,
  ownerName,
  isDeleting,
  error,
}: DeleteRepositoryDialogProps) {
  const fullName = `${ownerName}/${repositoryName}`;

  return (
    <ConfirmDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={`Delete repository "${fullName}"?`}
      description={
        <>
          This will permanently delete the{" "}
          <strong className="text-foreground">{fullName}</strong> repository,
          including all branches, commits, and collaborator associations. This
          cannot be undone.
        </>
      }
      confirmationText={fullName}
      confirmLabel="Delete this repository"
      pendingLabel="Deleting..."
      onConfirm={onDelete}
      isPending={isDeleting}
      error={error}
    />
  );
}
