import { serverGetOrNotFound, serverGet } from '@/shared/api/server-api';
import type { AccountDto, BalancesDto } from '@gastos/shared';
import { BalancesView } from '@/features/balances/components/BalancesView';

export default async function AccountBalancesPage(props: {
  params: Promise<{ accountId: string }>;
}) {
  const { accountId } = await props.params;

  const [account, balances] = await Promise.all([
    serverGetOrNotFound<AccountDto>(`/accounts/${accountId}`),
    serverGet<BalancesDto>(`/accounts/${accountId}/balances`),
  ]);

  return <BalancesView account={account} balances={balances} />;
}
