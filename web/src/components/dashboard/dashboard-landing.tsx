"use client";

import { useDashboardSession } from "@/components/dashboard/session-provider";
import { PlatformDashboardView } from "@/components/mosque/admin/platform-dashboard-view";
import { DashboardOverview } from "@/components/mosque/overview/overview-view";

/** The platform overview for a super admin outside any mosque; otherwise the mosque's own. */
export function DashboardLanding() {
  const { isPlatformView } = useDashboardSession();
  return isPlatformView ? <PlatformDashboardView /> : <DashboardOverview />;
}
