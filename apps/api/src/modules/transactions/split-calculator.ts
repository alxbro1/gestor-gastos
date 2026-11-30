import { SplitMode } from '@gastos/shared';
import { AccountMember } from '../accounts/entities/account-member.entity';

export interface SplitResult {
  userId: string;
  amountArsMinor: number;
}

export function calculateSplits(
  splitMode: SplitMode,
  members: AccountMember[],
  totalAmountArsMinor: number,
): SplitResult[] {
  if (splitMode === SplitMode.NONE || members.length === 0) {
    return [];
  }

  if (splitMode === SplitMode.EQUAL) {
    const count = members.length;
    const baseShare = Math.floor(totalAmountArsMinor / count);
    const remainder = totalAmountArsMinor % count;

    return members.map((member, index) => {
      const extraCent = index < remainder ? 1 : 0;
      return {
        userId: member.userId,
        amountArsMinor: baseShare + extraCent,
      };
    });
  }

  if (splitMode === SplitMode.CUSTOM) {
    let allocatedTotal = 0;
    const splits: SplitResult[] = [];

    members.forEach((member, index) => {
      const percent = member.sharePercent ?? 0;
      if (index === members.length - 1) {
        splits.push({
          userId: member.userId,
          amountArsMinor: totalAmountArsMinor - allocatedTotal,
        });
      } else {
        const share = Math.round((totalAmountArsMinor * percent) / 100);
        allocatedTotal += share;
        splits.push({
          userId: member.userId,
          amountArsMinor: share,
        });
      }
    });

    return splits;
  }

  return [];
}
