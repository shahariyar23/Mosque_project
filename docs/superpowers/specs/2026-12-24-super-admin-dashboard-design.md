# Super admin dashboard for multiple mosques: design

Approved by the owner in conversation on 2026-12-24.

## Intent

One super admin runs many mosques (tenants) from one place, and can never change the wrong mosque's data by accident.

## Goals

1. Registering a mosque works. The web form sent `address`, which the API does not declare and rejects.
2. With no mosque selected, a super admin cannot read or write one mosque's data by falling back to their own home mosque.
3. Suspending the mosque currently entered does not lock the super admin out of the platform pages.
4. Staff of a suspended or inactive mosque cannot sign in, refresh a session, or use an existing token. Super admins are exempt.
5. Per-mosque account counts leave out deleted accounts, and `inactive` is not labelled "Suspended".
6. Separate menus: Platform (Overview, All Mosques, All Users, Audit Log) when no mosque is selected; the mosque menu after entering one.
7. Every page inside a mosque shows its name and an exit button.
8. Mosques can be added, edited, suspended and reactivated, and given further admins.

## Non-goals

- Subscriptions, fees or plans.
- Database schema changes.
- Any change to the menu of an ordinary mosque admin.

## Approaches

- **Repair the existing dashboard (chosen).** The overview, directory and `x-mosque-id` switching already exist.
- Rebuild from scratch: more work, and discards working screens.
- Hide the menus only, with no server rule: leaves the wrong-mosque write possible through the API.

## Left to the builder

File layout, wording, and how the server rule is expressed.
