'use client';

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';
import type { ProductionTrendPoint } from '@/types';

interface ProductionChartProps {
  data: ProductionTrendPoint[];
  height?: number;
}

const CustomTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string; payload: { date: string } }>;
  label?: string;
}) => {
  if (!active || !payload?.length) return null;

  const isoDate = payload[0]?.payload?.date;
  const dateLabel = isoDate ? format(parseISO(isoDate), 'MM/dd (EEE)', { locale: ko }) : '';

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-lg p-3 text-sm">
      <p className="font-medium text-gray-900 mb-2">{dateLabel}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 text-gray-600">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span>{entry.name}:</span>
          <span className="font-medium text-gray-900">{entry.value.toLocaleString()}kg</span>
        </div>
      ))}
    </div>
  );
};

export function ProductionChart({ data, height = 280 }: ProductionChartProps) {
  const formattedData = data.map((d) => ({
    ...d,
    dateLabel: format(parseISO(d.date), 'MM/dd', { locale: ko }),
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={formattedData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
        <XAxis
          dataKey="dateLabel"
          tick={{ fontSize: 12, fill: '#9CA3AF' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 12, fill: '#9CA3AF' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v: number) => `${v.toLocaleString()}`}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
          iconType="circle"
          iconSize={8}
        />
        <Bar dataKey="planned" name="계획" fill="#E5E7EB" radius={[3, 3, 0, 0]} maxBarSize={32} />
        <Bar dataKey="actual" name="실적" fill="#E8352A" radius={[3, 3, 0, 0]} maxBarSize={32} />
        <Line
          type="monotone"
          dataKey="goodQty"
          name="양품"
          stroke="#16A34A"
          strokeWidth={2}
          dot={{ r: 3, fill: '#16A34A' }}
          activeDot={{ r: 5 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
