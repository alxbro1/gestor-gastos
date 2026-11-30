import type { CategoryTotalDto } from '@gastos/shared';
import { formatMoney } from '@/shared/lib/money';

interface CategoryBreakdownProps {
  data: CategoryTotalDto[];
}

export function CategoryBreakdown({ data }: CategoryBreakdownProps) {
  if (data.length === 0) {
    return (
      <p className="text-xs text-slate-500 py-4 text-center">
        No hay gastos registrados para este mes.
      </p>
    );
  }

  const grandTotal = data.reduce((acc, curr) => acc + curr.totalArsMinor, 0);

  return (
    <div className="space-y-3">
      {data.map((cat) => {
        const percent = grandTotal > 0 ? (cat.totalArsMinor / grandTotal) * 100 : 0;
        return (
          <div key={cat.categoryId || 'none'} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="flex items-center gap-2 text-slate-800">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                {cat.name}
              </span>
              <span className="text-slate-600">
                {formatMoney(cat.totalArsMinor)} ({percent.toFixed(1)}%)
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${percent}%`,
                  backgroundColor: cat.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
