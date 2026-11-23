import { workspacesUrl } from "@omnidotdev/providers/react";
import { Button } from "@omnidotdev/thornberry/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardRoot,
  CardTitle,
} from "@omnidotdev/thornberry/card";
import {
  WorkspaceMenu,
  toWorkspaceOption,
} from "@omnidotdev/thornberry/workspace-switcher";
import {
  useNavigate,
  useRouteContext,
  useSearch,
} from "@tanstack/react-router";
import { CheckIcon, ChevronDownIcon, PlusIcon } from "lucide-react";

import signIn from "@/lib/auth/signIn";
import useHubLoginHint from "@/lib/auth/useHubLoginHint";
import { upgradePlanUrl } from "@/lib/billing/hubLinks";
import { ACCOUNT_URL, BASE_URL, hasBilling } from "@/lib/config/env.config";
import capitalizeFirstLetter from "@/lib/util/capitalizeFirstLetter";
import getTierFromEntitlements from "@/lib/util/getTierFromEntitlements";
import { cn } from "@/lib/utils";

import type { OrganizationClaim } from "@omnidotdev/providers/auth";
import type {
  EntitlementsResponse,
  Price,
  Subscription,
} from "@/lib/providers/billing";

interface Props {
  price: Price;
  orgSubscriptions?: Record<string, Subscription | null>;
  orgEntitlements?: Record<string, EntitlementsResponse | null>;
}

/**
 * Price card. A paid plan is bought on the Omni account hub, the one place Omni
 * plans are sold: picking a workspace opens the hub's confirm step for that plan
 * and workspace, which runs checkout and returns here
 */
export const PriceCard = ({
  price,
  orgSubscriptions = {},
  orgEntitlements = {},
}: Props) => {
  const { session } = useRouteContext({ strict: false });
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { tier?: string };

  const TIER_ORDER = ["free", "pro", "team"] as const;
  const getTierIndex = (t: string | null): number =>
    TIER_ORDER.indexOf((t ?? "free") as (typeof TIER_ORDER)[number]);

  const tier = price.metadata?.tier as string;
  const isTeamTier = tier === "team";
  const isFreeTier = tier === "free";

  // Resolve an org's tier, preferring the live Stripe subscription and falling
  // back to its billing entitlement. A null subscription (failed lookup, or a
  // comped/manually granted tier with no Stripe subscription) must not read as
  // "free" when the org actually holds a paid entitlement
  const getOrgTier = (orgId: string): string => {
    const subscription = orgSubscriptions[orgId];
    if (subscription) {
      // Product name is like "Arbor Pro" or "Arbor Team"
      const productName = subscription.product?.name?.toLowerCase() ?? "";
      if (productName.includes("team")) return "team";
      if (productName.includes("pro")) return "pro";
    }
    // Fall back to the entitlement tier (lowercased to match the app's keys)
    const entitlementTier = getTierFromEntitlements(
      orgEntitlements[orgId],
    )?.toLowerCase();
    if (entitlementTier) return entitlementTier;
    return "free";
  };

  // The context session is loosely typed here (strict: false), so pin the
  // org claim shape the menu and tier lookups rely on
  const allOrgs: OrganizationClaim[] = session?.organizations ?? [];

  const interval = price.recurring?.interval === "year" ? "year" : "month";

  // Hub links open the hub as the account Arbor is signed in as
  const loginHint = useHubLoginHint();

  // The account hub's confirm step for this plan, for a workspace or (none
  // given) letting the hub ask
  const planUrl = (workspaceSlug?: string) =>
    upgradePlanUrl(ACCOUNT_URL, BASE_URL, {
      plan: tier,
      interval,
      workspaceSlug,
      loginHint,
    });

  // A new workspace is created on the account hub's workspaces console
  const newWorkspaceUrl = workspacesUrl(ACCOUNT_URL, { loginHint });

  // Offer every workspace, upgradeable ones first; one already on this tier or
  // higher shows its plan and cannot be picked
  const canUpgrade = (org: OrganizationClaim) =>
    getTierIndex(getOrgTier(org.id)) < getTierIndex(tier);
  const workspaceOptions = [
    ...allOrgs.filter(canUpgrade).map((org) =>
      toWorkspaceOption(org, {
        status: { label: "Upgrade", tone: "brand" },
      }),
    ),
    ...allOrgs
      .filter((org) => !canUpgrade(org))
      .map((org) => {
        const orgTier = getOrgTier(org.id);

        return toWorkspaceOption(org, {
          status: {
            label:
              orgTier === tier
                ? "Current plan"
                : capitalizeFirstLetter(orgTier),
          },
          disabled: true,
        });
      }),
  ];

  // Picking a workspace opens the hub's confirm step for it
  const handleWorkspaceSelect = (workspaceId: string) => {
    const slug = allOrgs.find((org) => org.id === workspaceId)?.slug;
    const href = slug ? planUrl(slug) : "";

    if (href) window.location.assign(href);
  };

  // Paid plans are sold only when billing and the account hub are configured
  const canBuyPlan = hasBilling && !!planUrl();

  // Show dropdown if authenticated, has upgradeable orgs or can create new, paid tier, billing enabled
  const showDropdown =
    !!session && !isFreeTier && canBuyPlan && !!session.organizations?.length;

  // Paid tier without workspaces: the hub explains a plan needs a workspace
  // and offers to create one
  const noWorkspacePlanUrl =
    session && !isFreeTier && canBuyPlan && !session.organizations?.length
      ? planUrl()
      : "";

  // Check if this card's tier matches the URL param (for post-sign-in auto-open)
  const shouldAutoOpen = search.tier === tier && !!session;

  const handleClick = () => {
    if (!session) {
      // Not logged in - sign in first, redirect back to pricing with tier
      signIn({
        redirectUrl: `${BASE_URL}/pricing?tier=${tier}`,
      });
      return;
    }

    // Free tier - just go to repositories
    if (isFreeTier) {
      if (!session.organizations?.length) {
        navigate({ to: "/repositories" });
      } else {
        navigate({ to: "/repositories" });
      }
      return;
    }

    // No billing or account hub configured - just go to repositories
    if (!canBuyPlan) {
      navigate({ to: "/repositories" });
      return;
    }
  };

  const buttonContent = isFreeTier
    ? "Get Started"
    : `Continue with ${capitalizeFirstLetter(tier)}`;

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount / 100);
  };

  return (
    <CardRoot
      className={cn(
        "relative flex flex-1 flex-col border-2",
        isTeamTier && "border-primary bg-primary/5 shadow-lg shadow-primary/20",
      )}
    >
      {isTeamTier && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="rounded-full bg-primary px-3 py-1 font-medium text-primary-foreground text-sm">
            Recommended
          </span>
        </div>
      )}
      <CardHeader
        className={cn(
          "mb-4 rounded-xl rounded-b-none bg-muted pb-8 text-center",
          isTeamTier && "bg-primary/10",
        )}
      >
        <CardTitle className="font-bold text-2xl">
          {capitalizeFirstLetter(tier)}
        </CardTitle>
        <CardDescription className="mt-2 text-muted-foreground">
          {price.product?.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="pb-8 text-center">
        <div className="mb-8">
          <div className="flex items-baseline justify-center font-bold text-4xl">
            {formatPrice(price.unit_amount ?? 0)}
            <span className="ml-1 font-medium text-lg text-muted-foreground">
              {price.recurring && `/workspace/${price.recurring.interval}`}
            </span>
          </div>
        </div>

        <ul className="space-y-4 text-left">
          {price.product?.marketing_features.map((feature) => (
            <li key={feature.name} className="flex items-start gap-3">
              <div className="rounded-full bg-green-100 p-1 dark:bg-green-900">
                <CheckIcon
                  size={14}
                  className="text-green-600 dark:text-green-400"
                />
              </div>

              <span className="text-foreground leading-6">{feature.name}</span>
            </li>
          ))}
        </ul>
      </CardContent>

      <CardFooter className="mt-auto pt-8">
        {showDropdown ? (
          <WorkspaceMenu
            workspaces={workspaceOptions}
            onSelect={handleWorkspaceSelect}
            groupLabel="Your workspaces"
            defaultOpen={shouldAutoOpen}
            actions={
              newWorkspaceUrl
                ? [
                    {
                      id: "create-new",
                      label: "New workspace",
                      icon: <PlusIcon className="size-4" />,
                      href: newWorkspaceUrl,
                    },
                  ]
                : []
            }
          >
            <Button
              variant={isTeamTier ? "solid" : "outline"}
              size="lg"
              className="w-full font-semibold"
            >
              {buttonContent}
              <ChevronDownIcon className="ml-2 h-4 w-4" />
            </Button>
          </WorkspaceMenu>
        ) : noWorkspacePlanUrl ? (
          <Button
            variant={isTeamTier ? "solid" : "outline"}
            size="lg"
            className="w-full font-semibold"
            asChild
          >
            <a href={noWorkspacePlanUrl}>{buttonContent}</a>
          </Button>
        ) : (
          <Button
            variant={isTeamTier ? "solid" : "outline"}
            size="lg"
            className="w-full font-semibold"
            onClick={handleClick}
          >
            {buttonContent}
          </Button>
        )}
      </CardFooter>
    </CardRoot>
  );
};
