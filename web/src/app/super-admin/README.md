# Super Admin routes

Each platform administration surface belongs in one of these route folders.

- `dashboard/` platform overview
- `mosques/` tenant directory and administration
- `users/` platform user governance
- `finance/` platform finance
- `analytics/` platform analytics
- `approvals/` approval queue
- `audit-log/` audit records
- `reports/` platform reports
- `settings/` platform settings

Create a `page.tsx` in a folder when that surface is implemented. Keep its API client in `src/services/super-admin/` and its reusable UI in `src/components/super-admin/`.
