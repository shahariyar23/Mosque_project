import { SetMetadata } from '@nestjs/common';

export const ALLOW_WITHOUT_MOSQUE_KEY = 'allowWithoutMosque';

/**
 * Marks a route a super admin may call while no mosque is selected.
 *
 * Everything else is refused in that state by `SelectedMosqueGuard`, because a tenant route reads
 * `actor.mosqueId` and would silently act on the super admin's own home mosque. Use it only where the
 * handler spans mosques, names its mosque explicitly, or concerns nothing but the caller's own account.
 */
export const AllowWithoutMosque = () => SetMetadata(ALLOW_WITHOUT_MOSQUE_KEY, true);
