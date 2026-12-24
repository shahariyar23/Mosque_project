"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * Which mosque a super admin is working inside, or `null` for the platform itself.
 *
 * Kept in `sessionStorage`, so the choice belongs to one browser tab. It used to be in `localStorage`,
 * which every tab shares: opening a second mosque silently moved the first tab's next save there too.
 *
 * Ordinary staff never use this. The server locks them to their own mosque whatever is sent.
 */

const STORAGE_KEY = "noor_active_mosque_id";
const EVENT_NAME = "noor:mosque_changed";

let memoryMosqueId: string | null = null;

export function getActiveMosqueId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(STORAGE_KEY) || memoryMosqueId;
  } catch {
    return memoryMosqueId;
  }
}

export function setActiveMosqueId(mosqueId: string | null): void {
  if (typeof window === "undefined") return;

  memoryMosqueId = mosqueId;
  try {
    if (mosqueId) sessionStorage.setItem(STORAGE_KEY, mosqueId);
    else sessionStorage.removeItem(STORAGE_KEY);
    // The value an earlier version shared between tabs.
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked; `memoryMosqueId` still holds the choice for this page.
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: mosqueId }));
}

export function subscribeTenantChange(callback: (mosqueId: string | null) => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const handler = (event: Event) => {
    const custom = event as CustomEvent<string | null>;
    callback(custom.detail ?? null);
  };
  window.addEventListener(EVENT_NAME, handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
  };
}

/** The selected mosque id, re-rendering when it changes. */
export function useActiveMosqueId(): string | null {
  return useSyncExternalStore(subscribeTenantChange, getActiveMosqueId, () => null);
}

/**
 * A monotonic signal for data hooks. The selected ID is read by apiClient at request time; this signal
 * tells mounted resource hooks that their previous response belongs to a different tenant context.
 */
export function useTenantRevision(): number {
  const [revision, setRevision] = useState(0);

  useEffect(() => subscribeTenantChange(() => setRevision((current) => current + 1)), []);

  return revision;
}
