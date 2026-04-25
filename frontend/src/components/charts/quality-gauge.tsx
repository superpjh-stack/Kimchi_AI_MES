'use client';

import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts';

interface QualityGaugeProps {
  passRate: number;
  totalInspected?: number;
  height?: number;
}

function getColor(rate: number): string {
  if (rate >= 95) return '#16A34A';
  if (rate >= 85) return '#D97706';
  return '#DC2626';
}

function getLabel(rate: number): string {
  if (rate >= 95) return '우수';
  if (rate >= 85) return '양호';
  return '주의';
}

export function QualityGauge({ passRate, totalInspected, height = 200 }: QualityGaugeProps) {
  const color = getColor(passRate);
  const label = getLabel(passRate);

  const data = [{ value: passRate, fill: color }];

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ height, width: height }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="65%"
            outerRadius="90%"
            barSize={12}
            data={data}
            startAngle={220}
            endAngle={-40}
          >
            <PolarAngleAxis
              type="number"
              domain={[0, 100]}
              angleAxisId={0}
              tick={false}
            />
            <RadialBar
              background={{ fill: '#F3F4F6' }}
              dataKey="value"
              angleAxisId={0}
              cornerRadius={6}
            />
          </RadialBarChart>
        </ResponsiveContainer>

        {/* Center text overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>
            {passRate.toFixed(1)}%
          </span>
          <span className="text-xs font-medium mt-0.5" style={{ color }}>
            {label}
          </span>
        </div>
      </div>

      {totalInspected !== undefined && (
        <p className="text-xs text-gray-500 mt-1">
          총 검사 {totalInspected.toLocaleString()}건
        </p>
      )}
    </div>
  );
}
