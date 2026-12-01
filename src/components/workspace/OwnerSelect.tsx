import { WorkspaceSelect } from "@omnidotdev/thornberry/workspace-select";
import { useRouteContext } from "@tanstack/react-router";

import type { WorkspaceOption } from "@omnidotdev/thornberry/workspace-switcher";

/** Value of the entry that creates under the user's own account */
export const PERSONAL_OWNER = "personal";

/** An Arbor workspace a repository or project can be created in */
export interface OwnerOrganization {
  rowId: string;
  name: string;
  slug: string;
  avatarUrl?: string | null;
}

interface Props {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  organizations: OwnerOrganization[];
}

/**
 * Owner picker for create flows: the user's own account, marked Personal, then
 * each Arbor workspace with its logo and handle, shown the way the switcher
 * shows them
 */
const OwnerSelect = ({ id, value, onValueChange, organizations }: Props) => {
  const { session } = useRouteContext({ strict: false });
  const user = session?.user;

  const options: WorkspaceOption[] = [
    {
      id: PERSONAL_OWNER,
      name: user?.name || user?.username || "Personal account",
      slug: user?.username ?? null,
      logo: user?.image ?? null,
      badge: "Personal",
    },
    ...organizations.map((org) => ({
      id: org.rowId,
      name: org.name,
      slug: org.slug,
      logo: org.avatarUrl ?? null,
    })),
  ];

  return (
    <WorkspaceSelect
      id={id}
      workspaces={options}
      value={value}
      onValueChange={onValueChange}
      className="w-full"
    />
  );
};

export default OwnerSelect;
