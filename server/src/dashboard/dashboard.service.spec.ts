import type { AuthenticatedUser } from '../common/types/authenticated-user';
import type { PrayerTimesService } from '../prayer-times/prayer-times.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { ReportsService } from '../reports/reports.service';
import { DashboardService } from './dashboard.service';

const actorWith = (role: string): AuthenticatedUser =>
  ({ id: 'u', mosqueId: 'm', role, permissions: [], deniedPermissions: [], isActive: true }) as unknown as AuthenticatedUser;

describe('DashboardService.overview', () => {
  const prisma = {
    mosque: { findUnique: jest.fn().mockResolvedValue({ timezone: 'Asia/Dhaka' }) },
    jumuahSchedule: { findFirst: jest.fn().mockResolvedValue(null) },
    approvalRequest: { count: jest.fn().mockResolvedValue(2) },
  };
  const reports = { headcount: jest.fn(), finance: jest.fn() };
  const prayerTimes = { getPrayerTimes: jest.fn().mockRejectedValue(new Error('down')) };
  const service = new DashboardService(
    prisma as unknown as PrismaService,
    reports as unknown as ReportsService,
    prayerTimes as unknown as PrayerTimesService,
  );

  beforeEach(() => jest.clearAllMocks());

  it('starts every block without waiting for the one before it', async () => {
    let finishHeadcount: (value: unknown) => void = () => undefined;
    reports.headcount.mockReturnValue(new Promise((resolve) => (finishHeadcount = resolve)));
    reports.finance.mockResolvedValue({ currency: 'BDT' });

    const pending = service.overview(actorWith('mosque_admin'));
    expect(reports.finance).toHaveBeenCalled();
    expect(prayerTimes.getPrayerTimes).toHaveBeenCalled();
    expect(prisma.approvalRequest.count).toHaveBeenCalled();

    finishHeadcount({ total: 1, active: 1, volunteers: 0 });
    await expect(pending).resolves.toMatchObject({
      users: { total: 1 },
      finance: { currency: 'BDT' },
      prayer: null,
      approvals: { pending: 2 },
    });
  });

  it('still never reads a block the caller may not see', async () => {
    const overview = await service.overview(actorWith('imam'));

    expect(overview.finance).toBeNull();
    expect(reports.finance).not.toHaveBeenCalled();
  });
});
