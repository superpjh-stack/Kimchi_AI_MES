'use client';

import { useState } from 'react';
import { format, subDays } from 'date-fns';
import { ko } from 'date-fns/locale';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  Factory,
  Settings2,
  AlertTriangle,
  CheckCircle,
  Truck,
  ThumbsDown,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

type Period = 'daily' | 'weekly' | 'monthly';

interface KpiSummaryItem {
  label: string;
  value: string;
  trend: number;
  trendLabel: string;
  isGoodWhenDown?: boolean;
  icon: React.ReactNode;
  iconBg: string;
}

const productionData = [
  { month: '11월', actual: 18500, target: 20000 },
  { month: '12월', actual: 21200, target: 20000 },
  { month: '1월', actual: 19800, target: 22000 },
  { month: '2월', actual: 20100, target: 22000 },
  { month: '3월', actual: 22500, target: 22000 },
  { month: '4월', actual: 16200, target: 22000 },
];

const defectData = [
  { name: '외관불량', value: 35, color: '#E8563A' },
  { name: '중량불량', value: 28, color: '#F59E0B' },
  { name: 'pH불량', value: 22, color: '#3B82F6' },
  { name: '염도불량', value: 10, color: '#8B5CF6' },
  { name: '기타', value: 5, color: '#6B7280' },
];

const qualityTrend = [
  { month: '11월', passRate: 95.2 },
  { month: '12월', passRate: 96.8 },
  { month: '1월', passRate: 96.1 },
  { month: '2월', passRate: 97.0 },
  { month: '3월', passRate: 97.5 },
  { month: '4월', passRate: 97.3 },
];

const recentPerformance = [
  { date: '04/19 (일)', production: 820, achievement: 89.2, defectRate: 2.1, passRate: 97.8, shipment: 750 },
  { date: '04/20 (월)', production: 1050, achievement: 95.5, defectRate: 2.5, passRate: 97.3, shipment: 980 },
  { date: '04/21 (화)', production: 1120, achievement: 101.8, defectRate: 1.9, passRate: 98.1, shipment: 1050 },
  { date: '04/22 (수)', production: 980, achievement: 89.1, defectRate: 3.2, passRate: 96.5, shipment: 920 },
  { date: '04/23 (목)', production: 1080, achievement: 98.2, defectRate: 2.3, passRate: 97.6, shipment: 1010 },
  { date: '04/24 (금)', production: 1150, achievement: 104.5, defectRate: 1.8, passRate: 98.4, shipment: 1090 },
  { date: '04/25 (토)', production: 680, achievement: 92.0, defectRate: 2.7, passRate: 97.1, shipment: 640 },
];

export default function KpiDashboardPage() {
  const [period, setPeriod] = useState<Period>('monthly');
  const [startDate, setStartDate] = useState('2026-04-01');
  const [endDate, setEndDate] = useState('2026-04-25');

  const kpiSummary: KpiSummaryItem[] = [
    {
      label: '생산 달성률',
      value: '94.2%',
      trend: 2.1,
      trendLabel: '지난달 대비',
      icon: <Factory className="h-5 w-5" />,
      iconBg: 'bg-brand-50 text-brand',
    },
    {
      label: 'OEE (설비종합효율)',
      value: '87.5%',
      trend: 1.3,
      trendLabel: '지난달 대비',
      icon: <Settings2 className="h-5 w-5" />,
      iconBg: 'bg-blue-50 text-blue-600',
    },
    {
      label: '불량률',
      value: '2.8%',
      trend: -0.5,
      trendLabel: '지난달 대비',
      isGoodWhenDown: true,
      icon: <AlertTriangle className="h-5 w-5" />,
      iconBg: 'bg-amber-50 text-amber-600',
    },
    {
      label: '품질 합격률',
      value: '97.3%',
      trend: 0.8,
      trendLabel: '지난달 대비',
      icon: <CheckCircle className="h-5 w-5" />,
      iconBg: 'bg-green-50 text-green-600',
    },
    {
      label: '출하 정시납기율',
      value: '98.1%',
      trend: 1.2,
      trendLabel: '지난달 대비',
      icon: <Truck className="h-5 w-5" />,
      iconBg: 'bg-purple-50 text-purple-600',
    },
    {
      label: '클레임 발생률',
      value: '0.2%',
      trend: -0.1,
      trendLabel: '지난달 대비',
      isGoodWhenDown: true,
      icon: <ThumbsDown className="h-5 w-5" />,
      iconBg: 'bg-red-50 text-red-500',
    },
  ];

  const getTrendColor = (trend: number, isGoodWhenDown?: boolean) => {
    if (isGoodWhenDown) return trend < 0 ? 'text-green-600' : 'text-red-500';
    return trend > 0 ? 'text-green-600' : 'text-red-500';
  };

  const getTrendIcon = (trend: number, isGoodWhenDown?: boolean) => {
    const isPositive = isGoodWhenDown ? trend < 0 : trend > 0;
    return isPositive
      ? <TrendingUp className="h-3.5 w-3.5" />
      : <TrendingDown className="h-3.5 w-3.5" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">KPI 대시보드</h1>
        <span className="text-sm text-gray-500">
          {format(new Date('2026-04-25'), 'yyyy년 MM월 dd일 기준', { locale: ko })}
        </span>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="flex rounded-lg border border-gray-200 overflow-hidden">
          {(['daily', 'weekly', 'monthly'] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                period === p
                  ? 'bg-brand text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {p === 'daily' ? '일간' : p === 'weekly' ? '주간' : '월간'}
            </button>
          ))}
        </div>
        <Input
          type="date"
          className="w-40"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <span className="flex items-center text-gray-400 text-sm">~</span>
        <Input
          type="date"
          className="w-40"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
        <Button variant="outline">조회</Button>
      </div>

      {/* KPI Summary Cards — 2 rows of 3 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpiSummary.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm"
          >
            <div className="flex items-start justify-between mb-4">
              <p className="text-sm font-medium text-gray-500">{kpi.label}</p>
              <div className={`rounded-xl p-2.5 ${kpi.iconBg}`}>{kpi.icon}</div>
            </div>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-gray-900 leading-none">{kpi.value}</span>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <span
                className={`flex items-center gap-0.5 text-xs font-medium ${getTrendColor(
                  kpi.trend,
                  kpi.isGoodWhenDown
                )}`}
              >
                {getTrendIcon(kpi.trend, kpi.isGoodWhenDown)}
                {kpi.trend > 0 ? '+' : ''}
                {kpi.trend}%
              </span>
              <span className="text-xs text-gray-400">{kpi.trendLabel}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Chart 1: Monthly production vs target */}
        <Card>
          <CardHeader>
            <CardTitle>월별 생산량 vs 목표</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={productionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}K`}
                />
                <Tooltip formatter={(v: number) => [`${v.toLocaleString()} kg`, '']} />
                <Legend />
                <Bar dataKey="actual" name="실적" fill="#E8563A" radius={[4, 4, 0, 0]} />
                <Line
                  type="monotone"
                  dataKey="target"
                  name="목표"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  strokeDasharray="5 5"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Chart 2: Defect type distribution */}
        <Card>
          <CardHeader>
            <CardTitle>불량유형 분포</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={defectData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  dataKey="value"
                >
                  {defectData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => [`${v}%`, '비율']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Chart 3: Quality pass rate trend */}
        <Card>
          <CardHeader>
            <CardTitle>품질 합격률 추이</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={qualityTrend}>
                <defs>
                  <linearGradient id="qualityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis domain={[93, 100]} tick={{ fontSize: 12 }} unit="%" />
                <Tooltip formatter={(v: number) => [`${v}%`, '합격률']} />
                <ReferenceLine
                  y={98}
                  stroke="#E8563A"
                  strokeDasharray="4 4"
                  label={{ value: '목표 98%', fontSize: 11, fill: '#E8563A' }}
                />
                <Area
                  type="monotone"
                  dataKey="passRate"
                  name="합격률"
                  stroke="#22C55E"
                  strokeWidth={2}
                  fill="url(#qualityGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent performance table */}
      <Card>
        <CardHeader>
          <CardTitle>최근 7일 성과 현황</CardTitle>
        </CardHeader>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>날짜</TableHead>
                  <TableHead>생산량 (kg)</TableHead>
                  <TableHead>달성률</TableHead>
                  <TableHead>불량률</TableHead>
                  <TableHead>품질합격률</TableHead>
                  <TableHead>출하량 (kg)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentPerformance.map((row) => (
                  <TableRow key={row.date}>
                    <TableCell className="font-medium">{row.date}</TableCell>
                    <TableCell>{row.production.toLocaleString()}</TableCell>
                    <TableCell>
                      <span className={`font-medium ${row.achievement >= 95 ? 'text-green-600' : 'text-amber-600'}`}>
                        {row.achievement}%
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`font-medium ${row.defectRate <= 3 ? 'text-green-600' : 'text-red-500'}`}>
                        {row.defectRate}%
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`font-medium ${row.passRate >= 97 ? 'text-green-600' : 'text-amber-600'}`}>
                        {row.passRate}%
                      </span>
                    </TableCell>
                    <TableCell>{row.shipment.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </div>
  );
}
