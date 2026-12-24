import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { ALLOW_WITHOUT_MOSQUE_KEY } from '../decorators/allow-without-mosque.decorator';
import { subjectOf } from './authorization';

/**
 * Makes a super admin choose a mosque before touching one mosque's records.
 *
 * Refusing is the default, so a controller added later is protected without anybody remembering to say
 * so. Ordinary accounts always carry their own mosque and never meet this guard's refusal.
 */
@Injectable()
export class SelectedMosqueGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (subjectOf(context)?.tenantContext !== 'global') return true;

    const allowed = this.reflector.getAllAndOverride<boolean>(ALLOW_WITHOUT_MOSQUE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (allowed) return true;

    throw new ForbiddenException({
      code: 'MOSQUE_NOT_SELECTED',
      message: 'Select a mosque first.',
    });
  }
}
