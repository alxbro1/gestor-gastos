import { calculateSuggestedTransfers } from './transfer-optimizer';

describe('Transfer optimizer', () => {
  it('correctly matches debtor and creditor', () => {
    const balances = [
      { userId: 'u1', name: 'User 1', paidArsMinor: 1000, owedArsMinor: 500, balanceArsMinor: 500 },
      { userId: 'u2', name: 'User 2', paidArsMinor: 0, owedArsMinor: 500, balanceArsMinor: -500 },
    ];
    const transfers = calculateSuggestedTransfers(balances);
    expect(transfers).toEqual([
      { fromUserId: 'u2', toUserId: 'u1', amountArsMinor: 500 },
    ]);
  });
});
