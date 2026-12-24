import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { MosquesManagementView } from "@/components/mosque/admin/mosques-management-view";
import { RequirePermission } from "@/components/finance/ui/permission-gate";

export const metadata: Metadata = {
  title: "Platform Mosques · Noor Mosque Management",
  description: "Central multi-tenant administration of registered mosques, credentials, and tenant boundaries.",
};

export default function AdminMosquesPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="All Mosques"
        subtitle="Register a mosque, edit its details, add administrators, suspend it, or enter its dashboard."
        crumbs={[
          { label: "Platform", href: "/dashboard" },
          { label: "All Mosques" },
        ]}
      />
      <RequirePermission anyOf={["platform.manage", "mosque.create"]} area="Platform Administration">
        <MosquesManagementView />
      </RequirePermission>
    </div>
  );
}

