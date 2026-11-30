import { MemberBalanceDto, SuggestedTransferDto } from '@gastos/shared';

export function calculateSuggestedTransfers(
  balances: MemberBalanceDto[],
): SuggestedTransferDto[] {
  const debtors = balances
    .filter((b) => b.balanceArsMinor < 0)
    .map((b) => ({ userId: b.userId, amount: -b.balanceArsMinor }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = balances
    .filter((b) => b.balanceArsMinor > 0)
    .map((b) => ({ userId: b.userId, amount: b.balanceArsMinor }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: SuggestedTransferDto[] = [];
  let dIdx = 0;
  let cIdx = 0;

  while (dIdx < debtors.length && cIdx < creditors.length) {
    const debtor = debtors[dIdx];
    const creditor = creditors[cIdx];
    if (!debtor || !creditor) break;

    const transferAmount = Math.min(debtor.amount, creditor.amount);

    if (transferAmount > 0) {
      transfers.push({
        fromUserId: debtor.userId,
        toUserId: creditor.userId,
        amountArsMinor: transferAmount,
      });

      debtor.amount -= transferAmount;
      creditor.amount -= transferAmount;
    }

    if (debtor.amount === 0) dIdx++;
    if (creditor.amount === 0) cIdx++;
  }

  return transfers;
}
