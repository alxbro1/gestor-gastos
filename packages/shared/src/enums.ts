export const Currency = { ARS: 'ARS', USD: 'USD' } as const;
export type Currency = (typeof Currency)[keyof typeof Currency];

export const RateSource = { BLUE: 'blue', OFICIAL: 'oficial', BOLSA: 'bolsa', TARJETA: 'tarjeta', MANUAL: 'manual' } as const;
export type RateSource = (typeof RateSource)[keyof typeof RateSource];
export const DEFAULT_RATE_SOURCE: RateSource = RateSource.BLUE;

export const AccountKind = { PERSONAL: 'PERSONAL', SHARED: 'SHARED' } as const;
export type AccountKind = (typeof AccountKind)[keyof typeof AccountKind];

export const SplitMode = { NONE: 'NONE', EQUAL: 'EQUAL', CUSTOM: 'CUSTOM' } as const;
export type SplitMode = (typeof SplitMode)[keyof typeof SplitMode];

export const MemberRole = { OWNER: 'OWNER', MEMBER: 'MEMBER' } as const;
export type MemberRole = (typeof MemberRole)[keyof typeof MemberRole];

export const InvitationStatus = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
} as const;
export type InvitationStatus = (typeof InvitationStatus)[keyof typeof InvitationStatus];

export const TransactionType = {
  EXPENSE: 'EXPENSE',
  INCOME: 'INCOME',
  RECURRING_EXPENSE: 'RECURRING_EXPENSE',
  PROJECTED_INCOME: 'PROJECTED_INCOME',
  DEBT_PAYABLE: 'DEBT_PAYABLE',
} as const;
export type TransactionType = (typeof TransactionType)[keyof typeof TransactionType];
