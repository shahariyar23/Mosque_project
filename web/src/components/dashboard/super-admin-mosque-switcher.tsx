"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/finance/ui/icon";
import { useDashboardSession } from "@/components/dashboard/session-provider";
import { fetchAdminMosques, type AdminMosqueSummary } from "@/services/adminMosqueService";
import { setActiveMosqueId } from "@/services/tenantStore";

export function SuperAdminMosqueSwitcher() {
  const router = useRouter();
  const { isSuperAdmin, activeMosqueId: activeId } = useDashboardSession();
  const [mosques, setMosques] = useState<AdminMosqueSummary[]>([]);
  const [open, setOpen] = useState(false);

  // Read again each time the list opens, so a mosque just registered or suspended is up to date.
  useEffect(() => {
    if (!isSuperAdmin) return;
    let mounted = true;
    fetchAdminMosques()
      .then((data) => {
        if (mounted) setMosques(data);
      })
      .catch((err) => {
        console.error("Failed to load mosques in switcher:", err);
      });
    return () => {
      mounted = false;
    };
  }, [isSuperAdmin, open]);

  if (!isSuperAdmin) {
    return null;
  }

  const selectedMosque = mosques.find((m) => m.id === activeId);

  const handleSelect = (id: string | null) => {
    setActiveMosqueId(id);
    setOpen(false);
    router.push(id ? `/admin/mosques/${id}/dashboard` : "/dashboard");
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 rounded-full border border-[#0d4d3b]/30 bg-[#0d4d3b]/10 px-3 py-1.5 text-[12px] font-semibold text-[#0d4d3b] transition hover:bg-[#0d4d3b]/15"
        aria-haspopup="true"
        aria-expanded={open}
        title="Switch mosque"
      >
        <Icon name="mosque" size={14} className="text-[#0d4d3b]" />
        <span className="max-w-[150px] truncate sm:max-w-[200px]">
          {activeId ? (selectedMosque?.name ?? "Selected mosque") : "All mosques"}
        </span>
        {selectedMosque?.code && (
          <span className="rounded bg-[#0d4d3b] px-1 py-0.2 text-[10px] text-white">
            {selectedMosque.code}
          </span>
        )}
        <Icon name="chevron-down" size={12} className="opacity-70" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-40 mt-1.5 w-64 rounded-lg border border-[#deddd3] bg-white py-1 shadow-lg">
            <div className="border-b border-[#e7e6dc] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#69726d]">
              Switch mosque
            </div>
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition ${
                activeId === null
                  ? "bg-[#0d4d3b]/10 font-bold text-[#0d4d3b]"
                  : "text-[#17211d] hover:bg-[#faf9f4]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon name="grid" size={14} />
                <span>All mosques (platform)</span>
              </div>
              {activeId === null && <Icon name="check" size={13} />}
            </button>

            <div className="my-1 border-t border-[#e7e6dc]" />

            <div className="max-h-56 overflow-y-auto">
              {mosques.filter((m) => m.status === "active").map((m) => {
                const isSelected = activeId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelect(m.id)}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? "bg-[#0d4d3b]/10 font-bold text-[#0d4d3b]"
                        : "text-[#17211d] hover:bg-[#faf9f4]"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-medium">{m.name}</p>
                      <p className="text-[10px] text-[#8b938d]">
                        {m.code ? `${m.code} · ` : ""}
                        {m.city || `/${m.slug}`}
                      </p>
                    </div>
                    {isSelected && <Icon name="check" size={13} className="shrink-0 text-[#0d4d3b]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

