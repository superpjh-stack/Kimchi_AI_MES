'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { ko } from 'date-fns/locale';
import type { AnomalyTimelinePoint } from '@/types';

interface AnomalyTimelineProps {
  data: AnomalyTimelinePoint[];
  height?: number;
}

const CustomTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ value: number; payload: { timestamp: string } }>;
  label?: string;
}) => {
  if (!active || !payload?.length) return null;

  const iso = payload[0]?.payload?.timestamp;
  const timeLabel = iso ? format(parseISO(iso), 'MM/dd HH:mm', { locale: ko }) : '';

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-lg p-3 text-sm">
      <p className="font-medium text-gray-900 mb-1">{timeLabel}</p>
      <p className="text-danger font-medium">{payload[0].value}건 이상감지</p>
    </div>
  );
};

export function AnomalyTimeline({ data, height = 140 }: AnomalyTimelineProps) {
  const formattedData = data.map((d) => ({
    ...d,
    timeLabel: format(parseISO(d.timestamp), 'HH:mm', { locale: ko }),
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={formattedData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="anomalyGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#DC2626" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
        <XAxis
          dataKey="timeLabel"
          tick={{ fontSize: 11, fill: '#9CA3AF' }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#9CA3AF' }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="count"
          stroke="#DC2626"
          strokeWidth={2}
          fill="url(#anomalyGradient)"
          dot={{ r: 3, fill: '#DC2626' }}
          activeDot={{ r: 5 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
