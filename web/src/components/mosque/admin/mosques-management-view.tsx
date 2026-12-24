"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/finance/ui/button";
import { ConfirmDialog } from "@/components/finance/ui/dialogs";
import { Icon } from "@/components/finance/ui/icon";
import { Panel, PanelBody, PanelHeader } from "@/components/finance/ui/panel";
import { InlineNotice } from "@/components/finance/ui/states";
import { DetailDrawer, DetailField, DetailGrid, DetailSection } from "@/components/ui/detail-drawer";
import { StatGrid } from "@/components/ui/stat-card";
import { useToast } from "@/components/ui/toast";
import { useDashboardSession } from "@/components/dashboard/session-provider";
import {
  AddMosqueAdminModal,
  EditMosqueModal,
  MosqueStatusBadge,
  RegisterMosqueModal,
} from "@/components/mosque/admin/mosque-forms";
import {
  fetchAdminMosques,
  fetchAdminMosque,
  setAdminMosqueStatus,
  type AdminMosqueSummary,
  type AdminMosqueDetail,
  type MosqueStatus,
} from "@/services/adminMosqueService";
import { clearApiCache } from "@/services/apiCache";
import { setActiveMosqueId } from "@/services/tenantStore";
import type { StatMetric } from "@/lib/mosque/types";
import { roleLabels } from "@/lib/permissions";

export function MosquesManagementView() {
  const router = useRouter();
  const { notify } = useToast();
  // The server lets only a super admin change mosque, so nobody else is offered it.
  const { isSuperAdmin, activeMosqueId } = useDashboardSession();
  const [mosques, setMosques] = useState<AdminMosqueSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | MosqueStatus>("all");

  // Which form is open
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminMosqueDetail | null>(null);
  const [addingAdminTo, setAddingAdminTo] = useState<AdminMosqueDetail | null>(null);

  // Detail Drawer state
  const [selectedMosqueId, setSelectedMosqueId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<AdminMosqueDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Status Change Dialog state
  const [statusDialogMosque, setStatusDialogMosque] = useState<AdminMosqueSummary | null>(null);
  const [targetStatus, setTargetStatus] = useState<MosqueStatus>("active");

  // Fetch all mosques
  const loadMosques = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchAdminMosques();
      setMosques(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load platform mosques.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMosques();
  }, []);

  // Fetch mosque detail when selected
  useEffect(() => {
    if (!selectedMosqueId) {
      setSelectedDetail(null);
      return;
    }
    let isMounted = true;
    setSelectedDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    fetchAdminMosque(selectedMosqueId)
      .then((detail) => {
        if (isMounted) setSelectedDetail(detail);
      })
      .catch((err) => {
        if (isMounted) setDetailError(err?.message || "Unable to load this mosque.");
      })
      .finally(() => {
        if (isMounted) setDetailLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [selectedMosqueId]);

  // Filtered Mosques
  const filteredMosques = useMemo(() => {
    return mosques.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        (m.code && m.code.toLowerCase().includes(q)) ||
        m.slug.toLowerCase().includes(q) ||
        (m.city && m.city.toLowerCase().includes(q))
      );
    });
  }, [mosques, statusFilter, search]);

  // Computed Metrics
  const metrics: StatMetric[] = useMemo(() => {
    const total = mosques.length;
    const active = mosques.filter((m) => m.status === "active").length;
    const suspended = mosques.filter((m) => m.status === "suspended").length;
    const totalAccounts = mosques.reduce(
      (acc, m) => acc + (m.stats?.usersCount ?? m.userCount ?? 0),
      0,
    );

    return [
      {
        id: "total-mosques",
        label: "Total Registered Mosques",
        value: total.toString(),
        hint: "Multi-tenant instances managed",
        tone: "neutral",
        icon: "mosque",
      },
      {
        id: "active-mosques",
        label: "Active Mosques",
        value: active.toString(),
        hint: "Serving congregations & portals",
        tone: "positive",
        icon: "check-circle",
      },
      {
        id: "suspended-mosques",
        label: "Suspended Mosques",
        value: suspended.toString(),
        hint: "Temporarily blocked from access",
        tone: suspended > 0 ? "warning" : "neutral",
        icon: "alert",
      },
      {
        id: "governed-users",
        label: "Governed Accounts",
        value: totalAccounts.toLocaleString(),
        hint: "Staff, imams & registered members",
        tone: "gold",
        icon: "users",
      },
    ];
  }, [mosques]);

  // A saved form answers with the whole mosque, so the open drawer needs no second request.
  const handleSaved = (mosque: AdminMosqueDetail, message: string) => {
    setAddModalOpen(false);
    setEditing(null);
    setAddingAdminTo(null);
    if (selectedMosqueId === mosque.id) setSelectedDetail(mosque);
    notify({ tone: "success", message, description: mosque.name });
    void loadMosques();
  };

  const enterMosque = (mosqueId: string) => {
    setActiveMosqueId(mosqueId);
    router.push(`/admin/mosques/${mosqueId}/dashboard`);
  };

  const handleConfirmStatusChange = async () => {
    if (!statusDialogMosque) return;
    const { id, name } = statusDialogMosque;
    try {
      await setAdminMosqueStatus(id, targetStatus);
      if (targetStatus !== "active" && activeMosqueId === id) setActiveMosqueId(null);
      notify({
        tone: "success",
        message: targetStatus === "active" ? "Mosque reactivated." : "Mosque suspended.",
        description: name,
      });
      await loadMosques();
      if (selectedMosqueId === id) setSelectedDetail(await fetchAdminMosque(id));
    } catch (err: any) {
      notify({ tone: "danger", message: "Could not change the status.", description: err?.message });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            onClick={() => {
              clearApiCache();
              void loadMosques();
            }}
            disabled={loading}
            className="flex items-center gap-1.5"
          >
            <Icon name="refresh" size={15} />
            <span>Refresh</span>
          </Button>
          <Button
            variant="primary"
            onClick={() => setAddModalOpen(true)}
            className="flex items-center gap-1.5"
          >
            <Icon name="plus" size={15} />
            <span>Register Mosque</span>
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <StatGrid metrics={metrics} />

      {/* Main Table Panel */}
      <Panel>
        <PanelHeader
          title="Registered Mosques"
          description={`${filteredMosques.length} ${filteredMosques.length === 1 ? "mosque" : "mosques"} found`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] sm:min-w-[260px]">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, code or city..."
                  className="w-full rounded-md border border-[#cfd4cd] bg-white py-1.5 pl-8 pr-3 text-xs text-[#17211d] placeholder:text-[#9aa19c] focus:border-[#0d4d3b] focus:outline-none"
                />
                <span className="absolute left-2.5 top-2 text-[#9aa19c]">
                  <Icon name="search" size={13} />
                </span>
              </div>
              <div className="flex rounded-md border border-[#cfd4cd] bg-[#f6f5ee] p-0.5 text-xs font-medium text-[#5c655f]">
                {(["all", "active", "suspended", "inactive"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded px-2.5 py-1 capitalize transition ${
                      statusFilter === tab
                        ? "bg-white font-semibold text-[#0d4d3b] shadow-sm"
                        : "hover:text-[#17211d]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          }
        />
        <PanelBody className="p-0">
          {error && (
            <div className="p-5">
              <InlineNotice tone="danger">{error}</InlineNotice>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-sm text-[#69726d]">
              <span className="animate-spin text-[#0d4d3b]">
                <Icon name="rotate" size={24} />
              </span>
              <p className="mt-3">Loading platform mosques...</p>
            </div>
          ) : filteredMosques.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center text-sm text-[#69726d]">
              <Icon name="mosque" size={32} />
              <p className="mt-3 font-semibold text-[#17211d]">No mosques found</p>
              <p className="mt-1 text-xs text-[#8b938d]">
                {search ? "Try adjusting your search criteria" : "Start by registering a new mosque."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e7e6dc] bg-[#faf9f4] text-[12px] font-semibold uppercase tracking-wider text-[#69726d]">
                    <th className="px-5 py-3">Mosque & Code</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Timezone</th>
                    <th className="px-4 py-3 text-center">Accounts</th>
                    <th className="px-4 py-3 text-center">Events</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e7e6dc]">
                  {filteredMosques.map((m) => {
                    const isSelectedContext = activeMosqueId === m.id;
                    return (
                      <tr
                        key={m.id}
                        className={`transition hover:bg-[#faf9f4] ${
                          isSelectedContext ? "bg-[#0d4d3b]/5" : ""
                        }`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#0d4d3b]/20 bg-[#0d4d3b]/10 text-[#0d4d3b]">
                              <Icon name="mosque" size={20} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-[#17211d]">{m.name}</span>
                                {m.code && (
                                  <span className="rounded bg-[#eaf2ed] px-1.5 py-0.5 text-[11px] font-bold text-[#0b4634]">
                                    {m.code}
                                  </span>
                                )}
                              </div>
                              <span className="block text-xs text-[#8b938d]">/{m.slug}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-xs text-[#5c655f]">
                          {m.city ? `${m.city}, ${m.country || ""}` : "Not specified"}
                        </td>
                        <td className="px-4 py-4 text-xs font-mono text-[#5c655f]">{m.timezone}</td>
                        <td className="px-4 py-4 text-center text-xs font-semibold tabular-nums text-[#17211d]">
                          {m.stats?.usersCount ?? m.userCount ?? 0}
                          <span className="ml-1 text-[11px] font-normal text-[#8b938d]">
                            ({m.stats?.adminsCount ?? m.adminCount ?? 0} admins)
                          </span>
                        </td>
                        <td className="px-4 py-4 text-center text-xs font-semibold tabular-nums text-[#17211d]">
                          {m.stats?.eventsCount ?? m.eventCount ?? 0}
                        </td>
                        <td className="px-4 py-4">
                          <MosqueStatusBadge status={m.status} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {isSuperAdmin && m.status === "active" ? (
                            <button
                              type="button"
                              onClick={() => enterMosque(m.id)}
                              title="Enter this mosque's dashboard"
                              className="inline-flex items-center gap-1 rounded-md border border-[#0d4d3b] bg-[#0d4d3b] px-2.5 py-1 text-xs font-semibold text-white shadow-2xs hover:bg-[#083528]"
                            >
                              <span>Enter Dashboard</span>
                              <Icon name="arrow-right" size={12} />
                            </button>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => setSelectedMosqueId(m.id)}
                              title="View details and staff"
                              className="rounded-md border border-[#cfd4cd] p-1 text-[#5c655f] hover:bg-white hover:text-[#17211d]"
                            >
                              <Icon name="eye" size={15} />
                            </button>

                            {m.status === "active" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setStatusDialogMosque(m);
                                  setTargetStatus("suspended");
                                }}
                                title="Suspend Mosque"
                                className="rounded-md border border-[#d99b93]/50 p-1 text-[#94291f] hover:bg-[#fbf2f1]"
                              >
                                <Icon name="pause" size={15} />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setStatusDialogMosque(m);
                                  setTargetStatus("active");
                                }}
                                title="Reactivate Mosque"
                                className="rounded-md border border-[#a1cca5]/50 p-1 text-[#0b4634] hover:bg-[#eaf2ed]"
                              >
                                <Icon name="check" size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </PanelBody>
      </Panel>

      {/* Mosque Detail Drawer */}
      <DetailDrawer
        open={Boolean(selectedMosqueId)}
        onClose={() => setSelectedMosqueId(null)}
        title={selectedDetail?.name || "Mosque Profile"}
        subtitle={selectedDetail?.code ? `Code: ${selectedDetail.code}` : undefined}
        badge={
          selectedDetail ? <MosqueStatusBadge status={selectedDetail.status} /> : null
        }
        footer={
          selectedDetail ? (
            <div className="flex items-center justify-between w-full">
              <Button
                variant={selectedDetail.status === "active" ? "danger" : "secondary"}
                onClick={() => {
                  setStatusDialogMosque(selectedDetail);
                  setTargetStatus(selectedDetail.status === "active" ? "suspended" : "active");
                }}
              >
                {selectedDetail.status === "active" ? "Suspend Mosque" : "Activate Mosque"}
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="secondary" icon="pencil" onClick={() => setEditing(selectedDetail)}>
                  Edit
                </Button>
                {isSuperAdmin && selectedDetail.status === "active" ? (
                  <Button variant="primary" onClick={() => enterMosque(selectedDetail.id)}>
                    Enter Dashboard
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null
        }
      >
        {detailError ? (
          <InlineNotice tone="danger" icon="alert">
            {detailError}
          </InlineNotice>
        ) : detailLoading || !selectedDetail ? (
          <div className="flex justify-center py-12 text-sm text-[#69726d]">
            <Icon name="rotate" size={20} className="animate-spin text-[#0d4d3b]" />
            <span className="ml-2">Loading mosque details...</span>
          </div>
        ) : (
          <div className="space-y-6">
            <DetailSection title="Mosque Information">
              <DetailGrid>
                <DetailField label="Public URL Slug" value={`/${selectedDetail.slug}`} />
                <DetailField label="Timezone" value={selectedDetail.timezone} />
                <DetailField label="City" value={selectedDetail.city || "—"} />
                <DetailField label="Country" value={selectedDetail.country || "—"} />
                <DetailField label="District" value={selectedDetail.district || "—"} />
                <DetailField label="Address" value={selectedDetail.addressLine || "—"} />
                <DetailField label="Email" value={selectedDetail.email || "—"} />
                <DetailField label="Phone" value={selectedDetail.phone || "—"} />
                <DetailField label="Domain" value={selectedDetail.domain || "—"} />
                <DetailField
                  label="Registered On"
                  value={new Date(selectedDetail.createdAt).toLocaleDateString()}
                />
              </DetailGrid>
            </DetailSection>

            <DetailSection title="Tenancy Summary">
              <DetailGrid>
                <DetailField label="Total Accounts" value={selectedDetail.stats.usersCount.toString()} />
                <DetailField label="Staff Admins" value={selectedDetail.stats.adminsCount.toString()} />
                <DetailField label="Public Events" value={selectedDetail.stats.eventsCount.toString()} />
                <DetailField
                  label="Announcements"
                  value={selectedDetail.stats.announcementsCount.toString()}
                />
              </DetailGrid>
            </DetailSection>

            <DetailSection title="Administrators">
              <Button
                size="sm"
                variant="secondary"
                icon="user-plus"
                className="mb-3"
                onClick={() => setAddingAdminTo(selectedDetail)}
              >
                Add administrator
              </Button>
              {selectedDetail.administrators?.length === 0 ? (
                <p className="text-xs text-[#8b938d]">No administrators assigned yet.</p>
              ) : (
                <div className="space-y-2">
                  {selectedDetail.administrators.map((admin) => (
                    <div
                      key={admin.id}
                      className="flex items-center justify-between rounded-md border border-[#e7e6dc] p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#17211d]">{admin.fullName}</p>
                        <p className="text-[#69726d]">{admin.email}</p>
                      </div>
                      <div className="text-right">
                        <span className="rounded bg-[#eaf2ed] px-2 py-0.5 text-[11px] font-medium text-[#0b4634]">
                          {roleLabels[admin.role as keyof typeof roleLabels] ?? admin.role}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </DetailSection>
          </div>
        )}
      </DetailDrawer>

      {addModalOpen ? (
        <RegisterMosqueModal
          onClose={() => setAddModalOpen(false)}
          onSaved={(mosque) => handleSaved(mosque, "Mosque registered.")}
        />
      ) : null}
      {editing ? (
        <EditMosqueModal
          mosque={editing}
          onClose={() => setEditing(null)}
          onSaved={(mosque) => handleSaved(mosque, "Changes saved.")}
        />
      ) : null}
      {addingAdminTo ? (
        <AddMosqueAdminModal
          mosque={addingAdminTo}
          onClose={() => setAddingAdminTo(null)}
          onSaved={(mosque) => handleSaved(mosque, "Administrator added.")}
        />
      ) : null}

      {/* Confirmation Dialog for Status Changes */}
      {statusDialogMosque && (
        <ConfirmDialog
          open={Boolean(statusDialogMosque)}
          onClose={() => setStatusDialogMosque(null)}
          onConfirm={handleConfirmStatusChange}
          title={targetStatus === "suspended" ? "Suspend Mosque?" : "Reactivate Mosque?"}
          description={
            targetStatus === "suspended"
              ? `Are you sure you want to suspend "${statusDialogMosque.name}"? Staff logins for this mosque will be rejected, but all existing data, records, and finances will be securely preserved.`
              : `Reactivating "${statusDialogMosque.name}" will restore staff access and public portal endpoints immediately.`
          }
          confirmLabel={targetStatus === "suspended" ? "Suspend Mosque" : "Reactivate"}
          tone={targetStatus === "suspended" ? "danger" : "primary"}
        />
      )}
    </div>
  );
}
