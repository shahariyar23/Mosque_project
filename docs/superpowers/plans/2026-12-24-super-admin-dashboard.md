# Super admin dashboard: implementation plan

**Goal:** One super admin runs many mosques safely from a platform dashboard with its own menu.

**Spec:** `docs/superpowers/specs/2026-12-24-super-admin-dashboard-design.md`

## Constraints

- No schema change. The menu of an ordinary mosque admin stays as it is.
- Never run `events.e2e.spec.ts` against the shared database: it creates and deletes a real event.

## Tasks

1. **Selected mosque rule (server).** `@AllowWithoutMosque()` and a global `SelectedMosqueGuard`: a request whose
   `tenantContext` is `global` gets 403 `MOSQUE_NOT_SELECTED` unless the route is marked. Marked: `admin/mosques`,
   `admin/audit-logs`, `auth`, `users`, `roles`, `permissions`, `search`, own notifications, own event registrations,
   and approval reads.
2. **Closed mosque (server).** `resolveSubject` and `login` refuse accounts of a mosque that is not active; super admins
   are exempt. A super admin who selects a closed mosque gets 403 `MOSQUE_UNAVAILABLE`, not a 401 that signs them out.
3. **Counts (server).** Per-mosque account counts leave out deleted accounts.
4. **Tenant selection (web).** Kept per browser tab, never sent to `/admin/mosques` or `/auth`, and cleared on
   `MOSQUE_UNAVAILABLE` and on sign-out.
5. **Mosque forms (web).** Create sends only fields the API declares; add edit and add-administrator forms.
6. **Menus and pages (web).** Platform menu, mosque menu, banner on every page, and a "choose a mosque" panel. All Users
   and Audit Log name each row's mosque. A new account goes to the entered mosque.

## Review focus

- Two tabs on different mosques: each tab writes only to its own.
- Suspending the entered mosque: platform pages keep working and the super admin stays signed in.
- An ordinary mosque admin sending `x-mosque-id`: still ignored.
- A super admin whose home mosque is suspended: can still sign in.
- Reloading `/admin/mosques/<id>/dashboard`: no request goes out before the mosque is selected.
