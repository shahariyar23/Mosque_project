import type { ExecutionContext, Type } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AdminMosquesController } from '../../admin-mosques/admin-mosques.controller';
import { ApprovalsController } from '../../approvals/approvals.controller';
import { AuditLogsController } from '../../audit/audit-logs.controller';
import { AuthController } from '../../auth/auth.controller';
import { EventsController } from '../../events/events.controller';
import { MosqueController } from '../../mosque/mosque.controller';
import { NotificationsController } from '../../notifications/notifications.controller';
import { UsersController } from '../../users/users.controller';
import { SelectedMosqueGuard } from './selected-mosque.guard';

function contextFor(
  controller: Type<unknown>,
  method: string,
  tenantContext?: 'global' | 'mosque',
): ExecutionContext {
  const handler = (controller.prototype as Record<string, unknown>)[method];
  if (typeof handler !== 'function') throw new Error(`no handler ${controller.name}.${method}`);

  return {
    getHandler: () => handler,
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => ({ user: { id: 'u', tenantContext } }) }),
  } as unknown as ExecutionContext;
}

describe('SelectedMosqueGuard', () => {
  const guard = new SelectedMosqueGuard(new Reflector());

  it.each([
    [EventsController, 'create'],
    [MosqueController, 'getMosque'],
    [MosqueController, 'updateMosque'],
    [ApprovalsController, 'create'],
    [ApprovalsController, 'approve'],
  ] as Array<[Type<unknown>, string]>)(
    'refuses %p.%s until a mosque is selected',
    (controller, method) => {
      let refusal: unknown;
      try {
        guard.canActivate(contextFor(controller, method, 'global'));
      } catch (error) {
        refusal = (error as { getResponse(): unknown }).getResponse();
      }
      expect(refusal).toMatchObject({ code: 'MOSQUE_NOT_SELECTED' });
      expect(guard.canActivate(contextFor(controller, method, 'mosque'))).toBe(true);
    },
  );

  it.each([
    [AdminMosquesController, 'getPlatformOverview'],
    [AuditLogsController, 'findAll'],
    [AuthController, 'me'],
    [UsersController, 'findAll'],
    [NotificationsController, 'getUnreadCount'],
  ] as Array<[Type<unknown>, string]>)(
    'allows the platform route %p.%s without one',
    (controller, method) => {
      expect(guard.canActivate(contextFor(controller, method, 'global'))).toBe(true);
    },
  );
});
