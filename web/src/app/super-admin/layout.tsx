import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SuperAdminGate } from "@/components/super-admin/super-admin-gate";

export const metadata: Metadata = {
  title: "Super Admin · Noor Platform",
  description: "Platform administration across all Noor mosque tenants.",
};

export default function SuperAdminLayout({ children }: { children: ReactNode }) {
  return <SuperAdminGate>{children}</SuperAdminGate>;
}
