import type {
  AccountKind,
  Currency,
  InvitationStatus,
  MemberRole,
  RateSource,
  SplitMode,
  TransactionType,
} from './enums';

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface UserDto {
  id: string;
  email: string;
  name: string;
  preferredRateSource: RateSource;
}

export interface AuthResponse {
  accessToken: string;
  user: UserDto;
}

export interface AccountMemberDto {
  userId: string;
  name: string;
  email: string;
  role: MemberRole;
  sharePercent: number | null;
}

export interface AccountDto {
  id: string;
  name: string;
  kind: AccountKind;
  splitMode: SplitMode;
  ownerId: string;
  members: AccountMemberDto[];
}

export interface InvitationDto {
  id: string;
  status: InvitationStatus;
  account: { id: string; name: string };
  inviter: { id: string; name: string; email: string };
  invitee: { id: string; name: string; email: string };
  createdAt: string;
}

export interface CategoryDto {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  accountId: string | null;
}

export interface TransactionDto {
  id: string;
  accountId: string;
  type: TransactionType;
  description: string;
  amountMinor: number;
  currency: Currency;
  exchangeRate: number;
  rateSource: RateSource | null;
  amountArsMinor: number;
  occurredAt: string;
  category: { id: string; name: string; color: string } | null;
  paidBy: { id: string; name: string };
  createdBy: { id: string; name: string };
  hasReceipt: boolean;
}

export interface MemberBalanceDto {
  userId: string;
  name: string;
  paidArsMinor: number;
  owedArsMinor: number;
  balanceArsMinor: number;
}

export interface SuggestedTransferDto {
  fromUserId: string;
  toUserId: string;
  amountArsMinor: number;
}

export interface BalancesDto {
  members: MemberBalanceDto[];
  suggestedTransfers: SuggestedTransferDto[];
}

export interface MonthlyTotalDto {
  month: string;
  incomeArsMinor: number;
  expenseArsMinor: number;
  projectedIncomeArsMinor: number;
  debtPayableArsMinor: number;
}

export interface CategoryTotalDto {
  categoryId: string | null;
  name: string;
  color: string;
  totalArsMinor: number;
}

export interface ExchangeRateDto {
  source: RateSource;
  buy: number;
  sell: number;
  updatedAt: string;
}

export interface PresignedUploadDto {
  uploadUrl: string;
  key: string;
}
