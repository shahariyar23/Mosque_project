"use client";

import { useRouter } from "next/navigation";
import { useDashboardSession } from "@/components/dashboard/session-provider";
import { Icon } from "@/components/finance/ui/icon";
import { setActiveMosqueId } from "@/services/tenantStore";

/** Names the mosque a super admin is inside, on every page, with the way back to the platform. */
export function SuperAdminMosqueBanner() {
  const router = useRouter();
  const { user, isSuperAdmin, activeMosqueId } = useDashboardSession();

  if (!isSuperAdmin || !activeMosqueId) return null;

  return (
    <div
      role="status"
      className="mb-5 flex flex-col gap-3 rounded-lg border border-[#0d4d3b]/25 bg-[#eaf2ed] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="flex min-w-0 items-center gap-2.5 text-sm text-[#17211d]">
        <Icon name="mosque" size={17} className="shrink-0 text-[#0d4d3b]" />
        <span className="min-w-0">
          You are inside <strong>{user?.mosqueName || "the selected mosque"}</strong>. Changes here affect this mosque
          only.
        </span>
      </p>
      <button
        type="button"
        onClick={() => {
          setActiveMosqueId(null);
          router.push("/dashboard");
        }}
        className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#0d4d3b] px-3 text-[13px] font-semibold text-white transition-colors hover:bg-[#083528] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d4d3b]"
      >
        <Icon name="chevron-left" size={14} />
        Exit to platform
      </button>
    </div>
  );
}
