import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard.handleRequest', () => {
  const guard = new JwtAuthGuard(new Reflector());

  it('keeps a mosque refusal a 403, so the web does not sign the super admin out', () => {
    const refusal = new ForbiddenException({ code: 'MOSQUE_UNAVAILABLE' });
    expect(() => guard.handleRequest(refusal, false)).toThrow(refusal);
  });

  it('turns every other failure into the same 401', () => {
    expect(() => guard.handleRequest(new Error('jwt expired'), false)).toThrow(UnauthorizedException);
    expect(() => guard.handleRequest(null, false)).toThrow(UnauthorizedException);
  });
});
