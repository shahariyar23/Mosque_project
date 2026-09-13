"use client";

import type { ReactNode } from "react";
import { DashboardSessionProvider } from "@/components/dashboard/session-provider";
import { useRequireAuth } from "@/components/auth/route-guards";

/** An isolated authenticated shell for platform routes. It deliberately does not render DashboardShell. */
export function SuperAdminGate({ children }: { children: ReactNode }) {
  const gate = useRequireAuth();
  if (gate.state !== "granted") return null;
  return <DashboardSessionProvider session={gate.session}>{children}</DashboardSessionProvider>;
}
