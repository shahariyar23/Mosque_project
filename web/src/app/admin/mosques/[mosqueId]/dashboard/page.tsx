"use client";

import { use, useLayoutEffect } from "react";
import { useRouter } from "next/navigation";
import { ChooseMosquePanel } from "@/components/dashboard/choose-mosque-panel";
import { useDashboardSession } from "@/components/dashboard/session-provider";
import { NoAccessState } from "@/components/finance/ui/states";
import { DashboardOverview } from "@/components/mosque/overview/overview-view";
import { setActiveMosqueId } from "@/services/tenantStore";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * Enters the mosque in the address, then shows its overview.
 *
 * A layout effect, so the selection is made before anything is painted or requested. It runs once per
 * address: if the API reports the mosque closed, the selection is cleared and making it again would loop.
 */
export default function MosqueSpecificDashboardPage({ params }: { params: Promise<{ mosqueId: string }> }) {
  const { mosqueId } = use(params);
  const router = useRouter();
  const { isSuperAdmin, activeMosqueId } = useDashboardSession();

  useLayoutEffect(() => {
    if (isSuperAdmin && UUID.test(mosqueId)) setActiveMosqueId(mosqueId);
  }, [isSuperAdmin, mosqueId]);

  if (!isSuperAdmin) {
    return (
      <NoAccessState
        area="This mosque's dashboard"
        description="Only a platform super admin can open another mosque's dashboard."
      />
    );
  }

  if (activeMosqueId === mosqueId) return <DashboardOverview key={mosqueId} />;

  return <ChooseMosquePanel onChoose={(id) => router.push(`/admin/mosques/${id}/dashboard`)} />;
}
