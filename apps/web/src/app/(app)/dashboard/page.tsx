import { serverGet } from '@/shared/api/server-api';
import type { CategoryTotalDto, MonthlyTotalDto } from '@gastos/shared';
import { Card } from '@/shared/ui/Card';
import { formatMoney } from '@/shared/lib/money';
import { currentMonthKey } from '@/shared/lib/dates';
import { CategoryBreakdown } from '@/features/reports/components/CategoryBreakdown';
import { MonthlyChartLazyWrapper } from '@/features/reports/components/MonthlyChartLazyWrapper';

export default async function DashboardPage() {
  const currentMonth = currentMonthKey();

  const [monthlyData, categoriesData] = await Promise.all([
    serverGet<MonthlyTotalDto[]>('/reports/monthly?months=12'),
    serverGet<CategoryTotalDto[]>(`/reports/by-category?month=${currentMonth}`),
  ]);

  const currentMonthTotal = monthlyData.find((d) => d.month === currentMonth) || {
    incomeArsMinor: 0,
    expenseArsMinor: 0,
    projectedIncomeArsMinor: 0,
    debtPayableArsMinor: 0,
  };

  const balanceArsMinor =
    currentMonthTotal.incomeArsMinor - currentMonthTotal.expenseArsMinor;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">
            Resumen consolidado de tus ingresos y gastos
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Ingresos reales ({currentMonth})
          </div>
          <div className="text-xl font-bold text-emerald-600 mt-2">
            {formatMoney(currentMonthTotal.incomeArsMinor)}
          </div>
          {currentMonthTotal.projectedIncomeArsMinor > 0 && (
            <div className="text-[11px] text-blue-600 font-medium mt-1">
              + {formatMoney(currentMonthTotal.projectedIncomeArsMinor)} proyectados
            </div>
          )}
        </Card>

        <Card>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Gastos ({currentMonth})
          </div>
          <div className="text-xl font-bold text-rose-600 mt-2">
            {formatMoney(currentMonthTotal.expenseArsMinor)}
          </div>
        </Card>

        <Card>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Liquidez actual ({currentMonth})
          </div>
          <div
            className={`text-xl font-bold mt-2 ${
              balanceArsMinor >= 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            {formatMoney(balanceArsMinor)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Ingresos reales − Gastos
          </div>
        </Card>

        <Card>
          <div className="text-xs font-semibold text-purple-600 uppercase tracking-wider">
            Pasivos / Deudas a pagar
          </div>
          <div className="text-xl font-bold text-purple-700 mt-2">
            {formatMoney(currentMonthTotal.debtPayableArsMinor)}
          </div>
          <div className="text-[11px] text-purple-500 font-medium mt-1">
            No resta de la liquidez
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card
            title="Evolución de los últimos 12 meses"
            subtitle="Comparativa de ingresos y gastos totales"
          >
            <MonthlyChartLazyWrapper data={monthlyData} />
          </Card>
        </div>

        <div>
          <Card
            title="Gastos por categoría"
            subtitle={`Mes actual (${currentMonth})`}
          >
            <CategoryBreakdown data={categoriesData} />
          </Card>
        </div>
      </div>
    </div>
  );
}
