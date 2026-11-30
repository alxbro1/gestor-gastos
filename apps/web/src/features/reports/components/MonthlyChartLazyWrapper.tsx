'use client';

import dynamic from 'next/dynamic';
import type { MonthlyTotalDto } from '@gastos/shared';
import { Skeleton } from '@/shared/ui/Skeleton';

const MonthlyChartInternal = dynamic(
  () => import('@/features/reports/components/MonthlyChart'),
  {
    ssr: false,
    loading: () => <Skeleton className="w-full h-72" />,
  },
);

export function MonthlyChartLazyWrapper({ data }: { data: MonthlyTotalDto[] }) {
  return <MonthlyChartInternal data={data} />;
}
