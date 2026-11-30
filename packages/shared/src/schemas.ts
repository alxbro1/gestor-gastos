import { z } from 'zod';
import { Currency, RateSource, SplitMode, TransactionType } from './enums';

const PASSWORD_MIN_LENGTH = 8;
const NAME_MAX_LENGTH = 80;
const DESCRIPTION_MAX_LENGTH = 160;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(NAME_MAX_LENGTH),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(PASSWORD_MIN_LENGTH),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const createAccountSchema = z.object({
  name: z.string().trim().min(2).max(NAME_MAX_LENGTH),
  splitMode: z.nativeEnum(SplitMode),
});
export type CreateAccountInput = z.infer<typeof createAccountSchema>;

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});
export type InviteInput = z.infer<typeof inviteSchema>;

export const transactionSchema = z.object({
  type: z.nativeEnum(TransactionType),
  description: z.string().trim().min(1).max(DESCRIPTION_MAX_LENGTH),
  amount: z.coerce.number().positive(),
  currency: z.nativeEnum(Currency),
  exchangeRate: z.coerce.number().positive().optional(),
  rateSource: z.nativeEnum(RateSource).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  paidById: z.string().uuid().optional(),
  occurredAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  receiptKey: z.string().max(255).nullable().optional(),
});
export type TransactionInput = z.infer<typeof transactionSchema>;
