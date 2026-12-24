"use client";

import { useCallback } from "react";
import { ButtonLink } from "@/components/finance/ui/button";
import { Icon } from "@/components/finance/ui/icon";
import { Panel, PanelBody, PanelHeader } from "@/components/finance/ui/panel";
import { FinanceEmptyState, FinanceErrorState } from "@/components/finance/ui/states";
import { useResource } from "@/components/ui/use-resource";
import { fetchAdminMosques } from "@/services/adminMosqueService";
import { setActiveMosqueId } from "@/services/tenantStore";

/**
 * Stands in for a mosque's page while a super admin has no mosque selected.
 *
 * Choosing one here keeps the address, so a bookmarked page opens as soon as the mosque is known.
 */
export function ChooseMosquePanel({ onChoose }: { onChoose?: (mosqueId: string) => void }) {
  const load = useCallback(() => fetchAdminMosques(), []);
  const { data, error, reload } = useResource(load);
  const open = data?.filter((mosque) => mosque.status === "active") ?? [];

  return (
    <Panel>
      <PanelHeader
        title="Choose a mosque"
        description="This page shows one mosque's records. Choose which mosque to open."
        icon="mosque"
        actions={
          <ButtonLink href="/dashboard/admin/mosques" variant="secondary" size="sm">
            All Mosques
          </ButtonLink>
        }
      />
      <PanelBody>
        {error ? (
          <FinanceErrorState title="Unable to load the mosques." description={error} onRetry={reload} />
        ) : !data ? (
          <p className="py-8 text-center text-sm text-[#69726d]">Loading mosques…</p>
        ) : open.length === 0 ? (
          <FinanceEmptyState
            icon="mosque"
            title="No active mosque."
            description="Register a mosque, or reactivate one, from All Mosques."
          />
        ) : (
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {open.map((mosque) => (
              <li key={mosque.id}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveMosqueId(mosque.id);
                    onChoose?.(mosque.id);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg border border-[#deddd3] bg-white px-4 py-3 text-left transition-colors hover:border-[#0d4d3b] hover:bg-[#faf9f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d4d3b]"
                >
                  <Icon name="mosque" size={18} className="shrink-0 text-[#0d4d3b]" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#17211d]">{mosque.name}</span>
                    <span className="block truncate text-xs text-[#69726d]">
                      {[mosque.code, mosque.city].filter(Boolean).join(" · ") || `/${mosque.slug}`}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PanelBody>
    </Panel>
  );
}
