import capitalizeFirstLetter from "@/lib/util/capitalizeFirstLetter";

import type { EntitlementsResponse } from "@/lib/providers/billing";

/**
 * Resolve an org's plan tier from its billing entitlements.
 *
 * The tier lives in the entitlement whose featureKey is "tier"; its value is a
 * string, possibly JSONB-quoted (e.g. `"pro"`), so any surrounding quotes are
 * stripped. Returns null when no tier entitlement is present or its value is
 * not a non-empty string.
 */
const getTierFromEntitlements = (
  entitlements: EntitlementsResponse | null | undefined,
): string | null => {
  const raw = entitlements?.entitlements?.find(
    (entitlement) => entitlement.featureKey === "tier",
  )?.value;
  // The tier is the one entitlement Aether sends as a string
  if (typeof raw !== "string") return null;
  const stripped = raw.replace(/^"|"$/g, "");
  return stripped ? capitalizeFirstLetter(stripped) : null;
};

export default getTierFromEntitlements;
