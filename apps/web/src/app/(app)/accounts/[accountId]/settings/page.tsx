import { serverGetOrNotFound } from '@/shared/api/server-api';
import type { AccountDto } from '@gastos/shared';
import { AccountSettingsView } from '@/features/accounts/components/AccountSettingsView';

export default async function AccountSettingsPage(props: {
  params: Promise<{ accountId: string }>;
}) {
  const { accountId } = await props.params;
  const account = await serverGetOrNotFound<AccountDto>(`/accounts/${accountId}`);
  return <AccountSettingsView account={account} />;
}
