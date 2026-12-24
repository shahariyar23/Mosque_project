import type { PrismaService } from '../../prisma/prisma.service';
import { resolveSubject } from './resolve-subject';

const OPEN = { status: 'active', isActive: true };

function prismaWith(row: Record<string, unknown> | null): PrismaService {
  return { user: { findFirst: jest.fn().mockResolvedValue(row) } } as unknown as PrismaService;
}

function row(over: Record<string, unknown> = {}): Record<string, unknown> {
  return { id: 'u1', mosqueId: 'm1', role: 'mosque_admin', isActive: true, mosque: OPEN, ...over };
}

describe('resolveSubject', () => {
  it('returns the person without the mosque row used for the check', async () => {
    const subject = await resolveSubject(prismaWith(row()), 'u1');
    expect(subject).toMatchObject({ id: 'u1', mosqueId: 'm1' });
    expect(subject).not.toHaveProperty('mosque');
  });

  it.each([
    { status: 'suspended', isActive: false },
    { status: 'inactive', isActive: false },
    { status: 'active', isActive: false },
    { status: 'suspended', isActive: true },
  ])('refuses staff of a closed mosque %p', async (mosque) => {
    await expect(resolveSubject(prismaWith(row({ mosque })), 'u1')).rejects.toMatchObject({
      response: { code: 'UNAUTHENTICATED' },
    });
  });

  it('lets a super admin through even when their home mosque is suspended', async () => {
    const mosque = { status: 'suspended', isActive: false };
    await expect(
      resolveSubject(prismaWith(row({ role: 'super_admin', mosque })), 'u1'),
    ).resolves.toMatchObject({ id: 'u1' });
  });
});
