/**
 * Remembers recent reads, so going back to a page does not wait for the server again.
 *
 * Every request crosses an ocean and costs a noticeable fraction of a second. Within this window the last
 * answer is reused, and a read already on its way is shared instead of being sent twice.
 *
 * Held in memory only: it belongs to one browser tab and a page reload empties it. Nothing about members
 * or money is written to the device.
 *
 * It is emptied by any write from this tab, by signing in or out, and by a Refresh button. So a person
 * always sees their own change at once; someone else's can take up to `PRIVATE_TTL_MS` to appear.
 */

const PRIVATE_TTL_MS = 30_000;
const PUBLIC_TTL_MS = 60_000;
const MAX_ENTRIES = 200;

/** Always asked for: sign-in state, the notification bell, and tickets being checked at a door. */
const NEVER_CACHED = ["/auth/", "/notifications", "/events/verify-ticket/"];

type Entry = { body: Promise<unknown>; expiresAt: number };

const entries = new Map<string, Entry>();

export function clearApiCache(): void {
  entries.clear();
}

/** `key` must name everything the answer depends on, the selected mosque included. */
export async function cachedRead(
  path: string,
  key: string,
  read: () => Promise<unknown>,
): Promise<unknown> {
  // Rendered on the server, this module would be shared between visitors.
  if (typeof window === "undefined" || NEVER_CACHED.some((prefix) => path.startsWith(prefix))) {
    return read();
  }

  let entry = entries.get(key);
  if (!entry || entry.expiresAt <= Date.now()) {
    const created: Entry = {
      body: read(),
      expiresAt: Date.now() + (path.startsWith("/public/") ? PUBLIC_TTL_MS : PRIVATE_TTL_MS),
    };
    entry = created;
    entries.delete(key);
    entries.set(key, created);
    if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value as string);

    // A failure is not an answer: the next attempt has to reach the server.
    created.body.catch(() => {
      if (entries.get(key) === created) entries.delete(key);
    });
  }

  // A copy each time, so one screen changing its rows cannot change another's.
  return structuredClone(await entry.body);
}
