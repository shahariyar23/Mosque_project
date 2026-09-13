import { RequirePermission } from "@/components/finance/ui/permission-gate";
import { SuperAdminDashboardView } from "@/components/super-admin/dashboard/super-admin-dashboard-view";

export default function SuperAdminDashboardPage() {
  return (
    <RequirePermission
      anyOf={["platform.manage"]}
      area="the Super Admin dashboard"
      description="Only platform administrators can view data across all mosques."
    >
      <SuperAdminDashboardView />
    </RequirePermission>
  );
}
