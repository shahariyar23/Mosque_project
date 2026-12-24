import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of, Subject, throwError } from 'rxjs';

import { PublicCacheInterceptor } from './public-cache.interceptor';

function contextFor(
  path: string,
  { method = 'GET', params = {}, query = {} }: { method?: string; params?: object; query?: object } = {},
): ExecutionContext {
  class Controller {}
  const handler = (): void => undefined;
  return {
    getType: () => 'http',
    getClass: () => Controller,
    getHandler: () => handler,
    switchToHttp: () => ({ getRequest: () => ({ method, path, params, query }) }),
  } as unknown as ExecutionContext;
}

const MOSQUE = '/api/v1/public/mosques/noor/mosque';

describe('PublicCacheInterceptor', () => {
  let interceptor: PublicCacheInterceptor;
  let handle: jest.Mock;
  let next: CallHandler;

  const run = (context: ExecutionContext): Promise<unknown> =>
    lastValueFrom(interceptor.intercept(context, next));

  beforeEach(() => {
    jest.useFakeTimers();
    interceptor = new PublicCacheInterceptor();
    let calls = 0;
    handle = jest.fn(() => of({ call: ++calls }));
    next = { handle };
  });

  afterEach(() => jest.useRealTimers());

  it('answers a repeated public read without running the handler again', async () => {
    const params = { slug: 'noor' };
    expect(await run(contextFor(MOSQUE, { params }))).toEqual({ call: 1 });
    expect(await run(contextFor(MOSQUE, { params }))).toEqual({ call: 1 });
  });

  it('reads again after a minute', async () => {
    await run(contextFor(MOSQUE));
    jest.advanceTimersByTime(60_001);
    expect(await run(contextFor(MOSQUE))).toEqual({ call: 2 });
  });

  it('never shares an answer between mosques, even at the same address', async () => {
    // `PublicTenantGuard` rewrites the slug from the Origin, so the path alone does not name the mosque.
    await run(contextFor(MOSQUE, { params: { slug: 'noor' } }));
    expect(await run(contextFor(MOSQUE, { params: { slug: 'uttara' } }))).toEqual({ call: 2 });
  });

  it('keeps different queries apart', async () => {
    await run(contextFor(MOSQUE, { query: { limit: '3' } }));
    expect(await run(contextFor(MOSQUE, { query: { limit: '6' } }))).toEqual({ call: 2 });
  });

  it('does not keep signed-in reads', async () => {
    await run(contextFor('/api/v1/users'));
    expect(await run(contextFor('/api/v1/users'))).toEqual({ call: 2 });
  });

  it('forgets everything after a write', async () => {
    await run(contextFor(MOSQUE));
    await run(contextFor('/api/v1/mosque', { method: 'PATCH' }));
    expect(await run(contextFor(MOSQUE))).toEqual({ call: 3 });
  });

  it('does not keep a read that a write overtook', async () => {
    const slow = new Subject<unknown>();
    handle.mockReturnValueOnce(slow);
    const reading = run(contextFor(MOSQUE));
    await run(contextFor('/api/v1/mosque', { method: 'PATCH' }));
    slow.next('old');
    slow.complete();
    await reading;

    expect(await run(contextFor(MOSQUE))).not.toBe('old');
  });

  it('does not keep failures or empty answers', async () => {
    handle.mockReturnValueOnce(throwError(() => new Error('down')));
    await expect(run(contextFor(MOSQUE))).rejects.toThrow('down');
    handle.mockReturnValueOnce(of(null));
    expect(await run(contextFor(MOSQUE))).toBeNull();
    expect(await run(contextFor(MOSQUE))).toEqual({ call: 1 });
  });
});
