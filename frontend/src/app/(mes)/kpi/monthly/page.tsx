'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

interface MonthScorecard {
  label: string;
  target: number;
  actual: number;
  unit: string;
  achievementRate: number;
  prevMonthDiff: string;
  grade: 'A' | 'B' | 'C' | 'D';
  isLowerBetter?: boolean;
}

const scorecard2026_04: MonthScorecard[] = [
  { label: '생산 달성률', target: 95, actual: 94.2, unit: '%', achievementRate: 99.2, prevMonthDiff: '+2.1%', grade: 'A' },
  { label: 'OEE (설비종합효율)', target: 90, actual: 87.5, unit: '%', achievementRate: 97.2, prevMonthDiff: '+1.3%', grade: 'B' },
  { label: '불량률', target: 3.0, actual: 2.8, unit: '%', achievementRate: 107.1, prevMonthDiff: '-0.5%', grade: 'A', isLowerBetter: true },
  { label: '품질 합격률', target: 98, actual: 97.3, unit: '%', achievementRate: 99.3, prevMonthDiff: '+0.8%', grade: 'A' },
  { label: '정시납기율', target: 99, actual: 98.1, unit: '%', achievementRate: 99.1, prevMonthDiff: '+1.2%', grade: 'A' },
  { label: '클레임 발생률', target: 0.5, actual: 0.2, unit: '%', achievementRate: 250, prevMonthDiff: '-0.1%', grade: 'A', isLowerBetter: true },
];

const comparisonData = [
  { metric: '생산달성률', current: 94.2, prev: 92.1 },
  { metric: 'OEE', current: 87.5, prev: 86.2 },
  { metric: '불량률', current: 2.8, prev: 3.3 },
  { metric: '품질합격률', current: 97.3, prev: 96.5 },
  { metric: '납기율', current: 98.1, prev: 96.9 },
];

const notableEvents = [
  { icon: '✅', text: '3월 대비 OEE 1.3% 개선', type: 'success' },
  { icon: '✅', text: '불량률 목표 달성 (2.8% < 3.0%)', type: 'success' },
  { icon: '⚠️', text: '생산 달성률 목표 미달 (94.2% < 95%)', type: 'warning' },
  { icon: '✅', text: '클레임 0건 달성', type: 'success' },
];

const GRADE_COLOR: Record<string, string> = {
  A: 'bg-green-100 text-green-700',
  B: 'bg-blue-100 text-blue-700',
  C: 'bg-amber-100 text-amber-700',
  D: 'bg-red-100 text-red-600',
};

export default function KpiMonthlyPage() {
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(4);

  const prevMonth = () => {
    if (month === 1) { setYear(year - 1); setMonth(12); }
    else setMonth(month - 1);
  };

  const nextMonth = () => {
    if (month === 12) { setYear(year + 1); setMonth(1); }
    else setMonth(month + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">월간 KPI 요약</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold text-gray-700 w-24 text-center">
            {year}년 {month}월
          </span>
          <Button variant="outline" size="sm" onClick={nextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Hero section */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <p className="text-lg font-semibold text-gray-600">{year}년 {month}월 종합성과</p>
              <div className="flex items-end gap-3 mt-2">
                <span className="text-6xl font-bold text-brand">94.5</span>
                <span className="text-2xl text-gray-400 mb-2">/ 100점</span>
              </div>
            </div>
            <div className="flex flex-col items-center gap-2">
              <div className="w-24 h-24 rounded-full border-4 border-green-400 flex items-center justify-center bg-green-50">
                <span className="text-4xl font-bold text-green-600">A</span>
              </div>
              <span className="text-sm font-medium text-green-600">우수</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">달성 KPI</p>
                <p className="text-2xl font-bold text-green-600">5</p>
                <p className="text-xs text-gray-400">/ 6개</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">미달 KPI</p>
                <p className="text-2xl font-bold text-amber-500">1</p>
                <p className="text-xs text-gray-400">/ 6개</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Scorecard table */}
      <Card>
        <CardHeader>
          <CardTitle>KPI 성과표</CardTitle>
        </CardHeader>
        <CardContent>
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>지표명</TableHead>
                  <TableHead>목표</TableHead>
                  <TableHead>실적</TableHead>
                  <TableHead>달성률</TableHead>
                  <TableHead>전월비교</TableHead>
                  <TableHead>등급</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scorecard2026_04.map((row) => (
                  <TableRow key={row.label}>
                    <TableCell className="font-medium">{row.label}</TableCell>
                    <TableCell>{row.target}{row.unit}</TableCell>
                    <TableCell>
                      <span className={`font-semibold ${
                        row.isLowerBetter
                          ? row.actual <= row.target ? 'text-green-600' : 'text-red-500'
                          : row.actual >= row.target ? 'text-green-600' : 'text-amber-600'
                      }`}>
                        {row.actual}{row.unit}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-gray-700">
                        {Math.min(row.achievementRate, 100).toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={row.prevMonthDiff.startsWith('+') ? 'text-green-600' : 'text-red-500'}>
                        {row.prevMonthDiff}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${GRADE_COLOR[row.grade]}`}>
                        {row.grade}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Comparison chart + Notable events */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>전월 비교 ({year}년 {month}월 vs {month - 1 === 0 ? 12 : month - 1}월)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} domain={[0, 105]} />
                <Tooltip formatter={(v: number) => [`${v}%`, '']} />
                <Legend />
                <Bar dataKey="prev" name="전월" fill="#D1D5DB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="current" name="당월" fill="#E8563A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>이달의 주요 사항</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {notableEvents.map((event, i) => (
                <li
                  key={i}
                  className={`flex items-start gap-2 p-3 rounded-lg text-sm ${
                    event.type === 'success' ? 'bg-green-50' : 'bg-amber-50'
                  }`}
                >
                  <span className="text-base leading-5">{event.icon}</span>
                  <span className={event.type === 'success' ? 'text-green-800' : 'text-amber-800'}>
                    {event.text}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
