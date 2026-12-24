import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { finalize, Observable, of, tap } from 'rxjs';

const TTL_MS = 60_000;

/** Query strings are the visitor's to choose, so the number of entries has to be bounded. */
const MAX_ENTRIES = 500;

interface Entry {
  body: unknown;
  expiresAt: number;
}

/**
 * Remembers answers to anonymous public reads for a minute, in this process's memory.
 *
 * Only `/public/mosques` routes: every visitor gets the same answer there. Signed-in reads depend on who
 * is asking and are never kept.
 *
 * An interceptor runs after the guards, and that order matters. `PublicTenantGuard` may replace the slug
 * with the one the Origin belongs to, so the key is built from the resolved params, never from the URL.
 * A shared cache in front of the server (a CDN) could not see that, and could serve one mosque's page on
 * another mosque's site.
 *
 * Any write handled here empties the cache. Another server instance does not hear about that write, so it
 * can go on answering with the old content until its minute is up.
 */
@Injectable()
export class PublicCacheInterceptor implements NestInterceptor {
  private readonly entries = new Map<string, Entry>();

  /** Counts writes, so a read that started before one is not stored after it. */
  private generation = 0;

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const request = context.switchToHttp().getRequest<Request>();

    if (request.method !== 'GET') {
      // Whatever the outcome: a write that failed part-way may still have changed something.
      return next.handle().pipe(finalize(() => this.clear()));
    }
    if (!request.path.includes('/public/mosques')) return next.handle();

    const key = [
      context.getClass().name,
      context.getHandler().name,
      request.path,
      JSON.stringify(request.params),
      JSON.stringify(request.query),
    ].join('|');

    const entry = this.entries.get(key);
    if (entry && entry.expiresAt > Date.now()) return of(entry.body);

    const { generation } = this;
    return next.handle().pipe(
      tap((body: unknown) => {
        // `null` can mean "unavailable just now", as with prayer times, so it is asked for again.
        if (body !== null && body !== undefined && generation === this.generation) {
          this.store(key, body);
        }
      }),
    );
  }

  private store(key: string, body: unknown): void {
    this.entries.delete(key);
    this.entries.set(key, { body, expiresAt: Date.now() + TTL_MS });
    if (this.entries.size > MAX_ENTRIES) {
      const [oldest] = this.entries.keys();
      this.entries.delete(oldest);
    }
  }

  private clear(): void {
    this.generation += 1;
    this.entries.clear();
  }
}
