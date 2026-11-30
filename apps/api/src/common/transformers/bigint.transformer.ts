import { ValueTransformer } from 'typeorm';

export const bigintTransformer: ValueTransformer = {
  to: (entityValue: number | null | undefined): string | null => {
    if (entityValue === null || entityValue === undefined) return null;
    return Math.round(entityValue).toString();
  },
  from: (databaseValue: string | number | null | undefined): number => {
    if (databaseValue === null || databaseValue === undefined) return 0;
    return Number(databaseValue);
  },
};
