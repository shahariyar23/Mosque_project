"use client";

import type { ComponentProps } from "react";
import { PageHeader } from "@/components/dashboard/page-header";
import { useDashboardSession } from "@/components/dashboard/session-provider";

type HeaderProps = ComponentProps<typeof PageHeader>;

/** A page head for screens that list one mosque's records, or every mosque's at platform level. */
export function ScopedPageHeader({ platform, ...mosque }: HeaderProps & { platform: HeaderProps }) {
  const { isPlatformView } = useDashboardSession();
  return <PageHeader {...(isPlatformView ? platform : mosque)} />;
}
