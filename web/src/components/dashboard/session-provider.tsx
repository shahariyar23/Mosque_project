"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import {
  scopeFor,
  type DataScope,
  type Permission,
  type Position,
  type SessionUser,
} from "@/lib/permissions";
import type { Session } from "@/lib/session";
import { useMosqueBranding } from "@/components/mosque-branding-provider";
import { useActiveMosqueId } from "@/services/tenantStore";

/**
 * Carries the already-resolved session down to the interactive parts of the shell.
 *
 * Spec 0003 AC-7: the permission list is resolved once per request on the server, in the dashboard
 * layout, and handed here as props. Nothing in this file reads a cookie, decodes a token, or touches
 * `localStorage` — a client that can edit its own permission list is not a permission check.
 *
 * The value survives the arrival of real authentication unchanged. Only the layout's `getSession()`
 * call changes.
 */
type SessionValue = {
  /** `null` only when a component renders outside the provider, which is a wiring bug. */
  user: SessionUser | null;
  permissions: Permission[];
  positions: Position[];
  can: (permission: Permission) => boolean;
  canAny: (permissions: Permission[]) => boolean;
  canAll: (permissions: Permission[]) => boolean;
  /** Resolves a page to "all" / "own" / "none" — see `scopeFor` in the registry. */
  scope: (all: Permission, own: Permission) => DataScope;
  /** A platform super admin. By role alone, because the server only lets that role change mosque. */
  isSuperAdmin: boolean;
  /** The mosque a super admin is inside. Always `null` for everyone else. */
  activeMosqueId: string | null;
  /** A super admin outside any mosque. */
  isPlatformView: boolean;
};

/**
 * Context default, used only outside the provider. It grants nothing: a missing provider is a
 * wiring bug, and the safe reading of a wiring bug is "deny", not "fall back to some default role".
 */
const SessionContext = createContext<SessionValue>({
  user: null,
  permissions: [],
  positions: [],
  can: () => false,
  canAny: () => false,
  canAll: () => false,
  scope: () => "none",
  isSuperAdmin: false,
  activeMosqueId: null,
  isPlatformView: false,
});

export function DashboardSessionProvider({
  session,
  children,
}: {
  session: Session;
  children: ReactNode;
}) {
  const { user: account, permissions } = session;
  const selectedMosqueId = useActiveMosqueId();
  const { branding } = useMosqueBranding();

  const isSuperAdmin = account.role === "super_admin";
  const activeMosqueId = isSuperAdmin ? selectedMosqueId : null;

  // The account's own mosque is the wrong one for a super admin: screens read `user.mosqueId` to say
  // where a new record belongs, and `user.mosqueName` to say whose records are on screen.
  const user = useMemo<SessionUser>(() => {
    if (!isSuperAdmin) return account;
    if (!activeMosqueId) return { ...account, mosqueId: "", mosqueName: "All mosques" };
    return { ...account, mosqueId: activeMosqueId, mosqueName: branding.name };
  }, [account, isSuperAdmin, activeMosqueId, branding.name]);

  const value = useMemo<SessionValue>(
    () => ({
      user,
      permissions,
      positions: user.positions,
      can: (permission) => permissions.includes(permission),
      canAny: (list) => list.some((permission) => permissions.includes(permission)),
      canAll: (list) => list.every((permission) => permissions.includes(permission)),
      scope: (all, own) => scopeFor(permissions, all, own),
      isSuperAdmin,
      activeMosqueId,
      isPlatformView: isSuperAdmin && !activeMosqueId,
    }),
    [user, permissions, isSuperAdmin, activeMosqueId],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useDashboardSession() {
  return useContext(SessionContext);
}
