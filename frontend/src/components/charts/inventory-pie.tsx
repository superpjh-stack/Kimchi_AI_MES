'use client';

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { InventoryComposition } from '@/types';

interface InventoryPieProps {
  data: InventoryComposition[];
  height?: number;
}

const COLORS = ['#E8352A', '#7C3AED', '#16A34A', '#D97706', '#2563EB', '#9CA3AF'];

const TYPE_LABELS: Record<string, string> = {
  RAW_MATERIAL: '원재료',
  SUB_MATERIAL: '부재료',
  FINISHED_GOOD: '완제품',
  PACKAGING: '포장재',
};

const CustomTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; payload: InventoryComposition }>;
}) => {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-lg p-3 text-sm">
      <p className="font-medium text-gray-900">{item.name}</p>
      <p className="text-gray-500 mt-0.5">{TYPE_LABELS[item.type] ?? item.type}</p>
      <p className="text-brand font-semibold mt-1">{item.value.toLocaleString()}kg</p>
      <p className="text-gray-400 text-xs">{item.percentage.toFixed(1)}%</p>
    </div>
  );
};

const renderCustomLabel = ({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
}: {
  cx: number;
  cy: number;
  midAngle: number;
  innerRadius: number;
  outerRadius: number;
  percent: number;
}) => {
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={600}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

export function InventoryPie({ data, height = 280 }: InventoryPieProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          outerRadius="70%"
          dataKey="value"
          nameKey="name"
          labelLine={false}
          label={renderCustomLabel}
        >
          {data.map((_, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: '12px' }}
          formatter={(value: string) => <span className="text-gray-600">{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
