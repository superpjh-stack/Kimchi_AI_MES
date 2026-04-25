'use client';

import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import type { ReactNode } from 'react';

interface KpiCardProps {
  title: string;
  value: string | number;
  unit?: string;
  trend?: number;
  previousLabel?: string;
  icon: ReactNode;
  iconBgClass?: string;
  className?: string;
  highlight?: boolean;
  isLoading?: boolean;
}

export function KpiCard({
  title,
  value,
  unit,
  trend,
  previousLabel,
  icon,
  iconBgClass = 'bg-brand-50 text-brand',
  className,
  highlight,
}: KpiCardProps) {
  const trendIsPositive = trend !== undefined && trend > 0;
  const trendIsNegative = trend !== undefined && trend < 0;
  const trendIsNeutral = trend === 0 || trend === undefined;

  return (
    <div
      className={twMerge(
        'bg-white rounded-xl border border-gray-200 p-5 shadow-sm',
        highlight ? 'ring-2 ring-brand ring-offset-1' : '',
        className
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <div className={twMerge('rounded-xl p-2.5', iconBgClass)}>
          {icon}
        </div>
      </div>

      <div className="flex items-end gap-2">
        <span className="text-3xl font-bold text-gray-900 leading-none">
          {typeof value === 'number' ? value.toLocaleString() : value}
        </span>
        {unit && (
          <span className="text-sm font-medium text-gray-500 mb-0.5">{unit}</span>
        )}
      </div>

      {trend !== undefined && (
        <div className="mt-2 flex items-center gap-1.5">
          {trendIsPositive && (
            <span className="flex items-center gap-0.5 text-xs font-medium text-success">
              <TrendingUp className="h-3.5 w-3.5" />
              +{Math.abs(trend).toFixed(1)}%
            </span>
          )}
          {trendIsNegative && (
            <span className="flex items-center gap-0.5 text-xs font-medium text-danger">
              <TrendingDown className="h-3.5 w-3.5" />
              {trend.toFixed(1)}%
            </span>
          )}
          {trendIsNeutral && (
            <span className="flex items-center gap-0.5 text-xs font-medium text-gray-400">
              <Minus className="h-3.5 w-3.5" />
              변동없음
            </span>
          )}
          {previousLabel && (
            <span className="text-xs text-gray-400">{previousLabel}</span>
          )}
        </div>
      )}
    </div>
  );
}
