import { serverGetOrNotFound, serverGet } from '@/shared/api/server-api';
import type {
  AccountDto,
  CategoryDto,
  CursorPage,
  TransactionDto,
} from '@gastos/shared';
import { AccountTransactionsView } from '@/features/transactions/components/AccountTransactionsView';

export default async function AccountDetailPage(props: {
  params: Promise<{ accountId: string }>;
}) {
  const { accountId } = await props.params;

  const [account, categories, initialPage] = await Promise.all([
    serverGetOrNotFound<AccountDto>(`/accounts/${accountId}`),
    serverGet<CategoryDto[]>(`/accounts/${accountId}/categories`),
    serverGet<CursorPage<TransactionDto>>(
      `/accounts/${accountId}/transactions?limit=20`,
    ),
  ]);

  return (
    <AccountTransactionsView
      account={account}
      categories={categories}
      initialPage={initialPage}
    />
  );
}
