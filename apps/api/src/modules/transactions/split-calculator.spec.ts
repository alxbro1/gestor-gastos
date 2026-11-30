import { calculateSplits } from './split-calculator';
import { SplitMode } from '@gastos/shared';
import { AccountMember } from '../accounts/entities/account-member.entity';

describe('Split calculator', () => {
  it('returns empty splits when splitMode is NONE', () => {
    const members = [{ userId: 'u1' }, { userId: 'u2' }] as AccountMember[];
    const result = calculateSplits(SplitMode.NONE, members, 1000);
    expect(result).toEqual([]);
  });

  it('splits equally and distributes remainder cents deterministically', () => {
    const members = [{ userId: 'u1' }, { userId: 'u2' }, { userId: 'u3' }] as AccountMember[];
    const result = calculateSplits(SplitMode.EQUAL, members, 100);
    expect(result).toEqual([
      { userId: 'u1', amountArsMinor: 34 },
      { userId: 'u2', amountArsMinor: 33 },
      { userId: 'u3', amountArsMinor: 33 },
    ]);
  });

  it('splits custom percentages correctly', () => {
    const members = [
      { userId: 'u1', sharePercent: 60 },
      { userId: 'u2', sharePercent: 40 },
    ] as AccountMember[];
    const result = calculateSplits(SplitMode.CUSTOM, members, 10000);
    expect(result).toEqual([
      { userId: 'u1', amountArsMinor: 6000 },
      { userId: 'u2', amountArsMinor: 4000 },
    ]);
  });
});
