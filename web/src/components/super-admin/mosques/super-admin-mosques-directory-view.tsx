"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/finance/ui/icon";
import { useDashboardSession } from "@/components/dashboard/session-provider";
import { formatCount } from "@/lib/mosque/format";
import { fetchPlatformOverview, type MosqueComparisonRow, type PlatformOverviewData } from "@/services/super-admin/platform-overview-service";
import { setActiveMosqueId } from "@/services/tenantStore";
import { useDebouncedValue } from "@/components/ui/use-debounced-value";

type DirectoryStatus = "all" | MosqueComparisonRow["status"];
type SortKey = "name" | "city" | "members" | "collections" | "status" | "lastActivity";

const statusLabels: Record<MosqueComparisonRow["status"], string> = {
  active: "Active",
  suspended: "Suspended",
  inactive: "Inactive",
};

const navGroups = [
  { label: "Overview", items: [{ label: "Dashboard", icon: "grid", href: "/super-admin/dashboard" }] },
  { label: "Mosques", items: [{ label: "All Mosques", icon: "mosque", href: "/super-admin/mosques" }, { label: "Applications", icon: "clipboard-check" }, { label: "Mosque Health", icon: "gauge" }] },
  { label: "People & Access", items: [{ label: "Users", icon: "users" }, { label: "Roles & Access", icon: "shield" }] },
  { label: "Finance", items: [{ label: "Financial Overview", icon: "wallet" }, { label: "Transactions", icon: "receipt" }, { label: "Reports", icon: "chart" }] },
  { label: "Administration", items: [{ label: "Audit Log", icon: "list", href: "/dashboard/audit" }, { label: "Settings", icon: "settings" }] },
] as const;

function initial(name: string) {
  return name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "M";
}

function displayDate(value: string | null) {
  if (!value) return "No activity recorded";
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "No activity recorded" : new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function statusClass(status: MosqueComparisonRow["status"]) {
  if (status === "active") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "suspended") return "border-red-200 bg-red-50 text-red-700";
  return "border-amber-200 bg-amber-50 text-amber-700";
}

export function SuperAdminMosquesDirectoryView() {
  const router = useRouter();
  const { user } = useDashboardSession();
  const [data, setData] = useState<PlatformOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<DirectoryStatus>("all");
  const [sort, setSort] = useState<SortKey>("name");
  const [descending, setDescending] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const settledSearch = useDebouncedValue(search);

  const reload = async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await fetchPlatformOverview());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load the mosque directory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
  }, []);

  useEffect(() => setPage(1), [settledSearch, status, sort, descending]);

  const rows = useMemo(() => {
    const query = settledSearch.trim().toLowerCase();
    const filtered = (data?.comparison ?? []).filter((mosque) => {
      const searchable = [mosque.name, mosque.code, mosque.slug, mosque.city, mosque.country]
        .filter((value): value is string => Boolean(value))
        .join(" ")
        .toLowerCase();
      return (status === "all" || mosque.status === status) && (!query || searchable.includes(query));
    });
    return filtered.sort((left, right) => {
      const values: Record<SortKey, [string | number, string | number]> = {
        name: [left.name, right.name],
        city: [left.city ?? "", right.city ?? ""],
        members: [left.stats.usersCount, right.stats.usersCount],
        collections: [left.stats.totalRevenue ?? 0, right.stats.totalRevenue ?? 0],
        status: [left.status, right.status],
        lastActivity: [left.lastActivity ?? "", right.lastActivity ?? ""],
      };
      const [a, b] = values[sort];
      const result = typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
      return descending ? -result : result;
    });
  }, [data, descending, settledSearch, sort, status]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const visibleRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const metrics = data?.metrics;
  const inactiveMosques = metrics ? Math.max(0, metrics.totalMosques - metrics.activeMosques - metrics.suspendedMosques) : 0;

  const selectSort = (key: SortKey) => {
    if (key === sort) setDescending((value) => !value);
    else {
      setSort(key);
      setDescending(false);
    }
  };

  const switchToMosque = (mosqueId: string) => {
    setActiveMosqueId(mosqueId);
    router.push(`/admin/mosques/${mosqueId}/dashboard`);
  };

  return (
    <div className="min-h-dvh bg-[#f7f8fc] font-sans text-[#17233a] lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-[#20344a] text-slate-100 lg:flex">
        <div className="border-b border-white/10 px-4 py-4">
          <div className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-md bg-teal-600"><Icon name="mosque" size={18} /></span><div><p className="text-base font-semibold leading-none">NOOR</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-[.12em] text-slate-300">Platform Admin</p></div></div>
          <div className="mt-4 flex items-center justify-between rounded-lg bg-white/10 px-3 py-2"><div><p className="text-[11px] font-medium">Platform Overview</p><p className="text-[10px] text-slate-300">Switch to Mosque</p></div><Icon name="chevron-down" size={15} className="text-slate-300" /></div>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
          {navGroups.map((group) => <section key={group.label}><p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-[.1em] text-slate-400">{group.label}</p>{group.items.map((item) => {
            const active = item.href === "/super-admin/mosques";
            const classes = `flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[12px] transition ${active ? "bg-teal-600 text-white" : "text-slate-200 hover:bg-white/10"}`;
            return item.href ? <button key={item.label} type="button" onClick={() => router.push(item.href)} className={classes}><Icon name={item.icon} size={16} /><span>{item.label}</span></button> : <div key={item.label} className={`${classes} cursor-default opacity-70`} aria-disabled="true"><Icon name={item.icon} size={16} /><span>{item.label}</span></div>;
          })}</section>)}
        </nav>
        <div className="m-3 flex items-center gap-2 rounded-md bg-white/5 px-3 py-2 text-[10px] text-slate-300"><span className="h-2 w-2 rounded-full bg-teal-300" />Platform services connected</div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex min-h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
          <div className="text-xs text-slate-500">Platform <span className="px-2 text-slate-300">/</span> Mosques <span className="px-2 text-slate-300">/</span> <strong className="text-slate-800">All Mosques</strong></div>
          <div className="flex items-center gap-3"><button type="button" onClick={() => router.push("/dashboard/audit")} className="hidden items-center gap-2 rounded-md px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 sm:flex"><Icon name="list" size={16} />Audit log</button><div className="border-l border-slate-200 pl-3 text-right"><p className="text-xs font-semibold text-slate-800">{user?.fullName ?? "Super Admin"}</p><p className="text-[10px] text-slate-500">Super Admin</p></div><span className="grid h-8 w-8 place-items-center rounded-full bg-teal-700 text-white"><Icon name="user" size={16} /></span></div>
        </header>

        <div className="mx-auto max-w-[1680px] p-4 sm:p-6">
          <section className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div><div className="flex flex-wrap items-center gap-2"><h1 className="font-serif text-3xl font-bold tracking-tight text-slate-900">All Mosques Directory</h1><span className="rounded-full bg-teal-50 px-2 py-1 text-[10px] font-semibold text-teal-700">Platform network</span></div><p className="mt-1 text-sm text-slate-600">Manage and inspect mosque tenants available to your platform account.</p></div>
            <div className="flex flex-wrap gap-2"><button type="button" disabled title="Export needs a dedicated platform export endpoint." className="inline-flex cursor-not-allowed items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-400"><Icon name="download" size={16} />Export CSV / PDF</button><button type="button" onClick={() => router.push("/dashboard/audit")} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"><Icon name="list" size={16} />Audit Logs</button><button type="button" onClick={() => router.push("/dashboard/admin/mosques")} className="inline-flex items-center gap-2 rounded-md bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800"><Icon name="plus" size={16} />Onboard New Mosque</button></div>
          </section>

          <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Total mosques" value={metrics ? formatCount(metrics.totalMosques) : "—"} detail="Tenants registered on the platform" tone="teal" />
            <Metric label="Active tenants" value={metrics ? formatCount(metrics.activeMosques) : "—"} detail="Available for Super Admin switching" tone="green" />
            <Metric label="Pending onboarding" value="Not tracked" detail="The current API has no pending status" tone="slate" />
            <Metric label="Suspended / inactive" value={metrics ? formatCount(metrics.suspendedMosques + inactiveMosques) : "—"} detail="Unavailable tenant accounts" tone="red" />
          </section>

          <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="relative min-w-0 xl:w-80"><Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, code, city, country..." className="h-9 w-full rounded-md bg-slate-50 pl-9 pr-3 text-xs outline-none ring-teal-600 transition focus:ring-2" /></div>
              <div className="flex max-w-full overflow-x-auto rounded-md bg-slate-100 p-1">{(["all", "active", "inactive", "suspended"] as DirectoryStatus[]).map((item) => <button key={item} type="button" onClick={() => setStatus(item)} className={`whitespace-nowrap rounded px-3 py-1.5 text-[11px] font-medium ${status === item ? "bg-white text-teal-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{item === "all" ? `All (${metrics?.totalMosques ?? 0})` : `${statusLabels[item]} (${item === "active" ? metrics?.activeMosques ?? 0 : item === "suspended" ? metrics?.suspendedMosques ?? 0 : inactiveMosques})`}</button>)}</div>
            </div>

            {loading && !data ? <DirectoryMessage icon="refresh" title="Loading the mosque directory" detail="Fetching authorized platform mosque data." /> : error && !data ? <DirectoryMessage icon="alert" title="The mosque directory could not load" detail={error} action={reload} /> : <><div className="overflow-x-auto"><table className="w-full min-w-[1300px] text-left"><thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-[.07em] text-slate-500"><tr><SortHeader label="Mosque & identification" sortKey="name" current={sort} descending={descending} onSort={selectSort} /><SortHeader label="Location & district" sortKey="city" current={sort} descending={descending} onSort={selectSort} /><th className="px-4 py-3">Lead Imam & Admin</th><SortHeader label="Musalli / capacity" sortKey="members" current={sort} descending={descending} onSort={selectSort} /><SortHeader label="MTD collections" sortKey="collections" current={sort} descending={descending} onSort={selectSort} /><SortHeader label="Status" sortKey="status" current={sort} descending={descending} onSort={selectSort} /><th className="px-4 py-3">Heartbeat & DNS</th><SortHeader label="Last pulse" sortKey="lastActivity" current={sort} descending={descending} onSort={selectSort} /><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{visibleRows.map((mosque) => <MosqueRow key={mosque.id} mosque={mosque} onSwitch={switchToMosque} />)}{visibleRows.length === 0 && <tr><td colSpan={9}><DirectoryMessage icon="inbox" title="No mosques match these filters" detail="Try a different name, code, city, or status." /></td></tr>}</tbody></table></div><div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><p>Showing {rows.length === 0 ? 0 : (page - 1) * pageSize + 1} to {Math.min(page * pageSize, rows.length)} of {rows.length} mosques</p><div className="flex items-center gap-2"><button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="rounded border border-slate-200 px-2.5 py-1.5 disabled:cursor-not-allowed disabled:opacity-45">Previous</button><span className="rounded bg-teal-700 px-2.5 py-1.5 font-semibold text-white">{page}</span><span>of {pageCount}</span><button type="button" disabled={page === pageCount} onClick={() => setPage((value) => value + 1)} className="rounded border border-slate-200 px-2.5 py-1.5 disabled:cursor-not-allowed disabled:opacity-45">Next</button></div></div></>}
          </section>
        </div>
      </main>
    </div>
  );
}

function Metric({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: "teal" | "green" | "red" | "slate" }) {
  const colors = { teal: "border-teal-100", green: "border-emerald-100", red: "border-red-100", slate: "border-slate-200" };
  return <section className={`rounded-xl border bg-white p-4 shadow-sm ${colors[tone]}`}><p className="text-[10px] font-semibold uppercase tracking-[.08em] text-slate-500">{label}</p><p className="mt-4 text-2xl font-semibold tabular-nums text-slate-900">{value}</p><p className="mt-2 text-[11px] text-slate-500">{detail}</p></section>;
}

function SortHeader({ label, sortKey, current, descending, onSort }: { label: string; sortKey: SortKey; current: SortKey; descending: boolean; onSort: (key: SortKey) => void }) {
  return <th className="px-4 py-3"><button type="button" onClick={() => onSort(sortKey)} className="inline-flex items-center gap-1 hover:text-slate-800">{label}{current === sortKey && <Icon name={descending ? "arrow-down" : "arrow-up"} size={12} />}</button></th>;
}

function MosqueRow({ mosque, onSwitch }: { mosque: MosqueComparisonRow; onSwitch: (id: string) => void }) {
  return <tr className="align-top text-xs text-slate-700 hover:bg-slate-50"><td className="px-4 py-3"><div className="flex items-start gap-2"><span className="grid h-8 w-8 shrink-0 place-items-center rounded bg-teal-50 text-[10px] font-bold text-teal-700">{initial(mosque.name)}</span><div><p className="font-semibold text-slate-900">{mosque.name}</p><p className="mt-0.5 font-mono text-[10px] text-slate-500">{mosque.code ?? mosque.slug}</p></div></div></td><td className="px-4 py-3"><p>{mosque.city ?? "Location not set"}</p><p className="mt-0.5 text-[10px] text-slate-500">{mosque.country ?? "Country not set"}</p></td><td className="px-4 py-3"><p className="text-slate-400">Not available</p><p className="mt-0.5 text-[10px] text-slate-500">Lead staff is not in this endpoint</p></td><td className="px-4 py-3"><p className="font-semibold tabular-nums text-slate-900">{formatCount(mosque.stats.usersCount)}</p><p className="mt-0.5 text-[10px] text-slate-500">Registered users, capacity not set</p></td><td className="px-4 py-3"><p className="text-slate-400">Not tracked</p><p className="mt-0.5 text-[10px] text-slate-500">No MTD source in this API</p></td><td className="px-4 py-3"><span className={`inline-flex rounded-full border px-2 py-1 text-[10px] font-semibold ${statusClass(mosque.status)}`}>{statusLabels[mosque.status]}</span></td><td className="px-4 py-3"><p className="text-slate-400">Not monitored</p><p className="mt-0.5 text-[10px] text-slate-500">Telemetry is unavailable</p></td><td className="px-4 py-3"><p className="text-[11px] text-slate-600">{displayDate(mosque.lastActivity)}</p></td><td className="px-4 py-3 text-right"><button type="button" onClick={() => onSwitch(mosque.id)} className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-[10px] font-semibold text-teal-800 hover:bg-teal-100">Switch to tenant<Icon name="arrow-right" size={13} /></button></td></tr>;
}

function DirectoryMessage({ icon, title, detail, action }: { icon: "refresh" | "alert" | "inbox"; title: string; detail: string; action?: () => void }) {
  return <div className="grid min-h-56 place-items-center p-6 text-center"><div><span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-500"><Icon name={icon} size={18} /></span><p className="mt-3 text-sm font-semibold text-slate-800">{title}</p><p className="mt-1 text-xs text-slate-500">{detail}</p>{action && <button type="button" onClick={action} className="mt-4 rounded-md bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800">Try again</button>}</div></div>;
}
