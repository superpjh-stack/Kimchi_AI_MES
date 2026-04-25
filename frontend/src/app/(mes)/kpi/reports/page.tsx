'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { notify } from '@/stores/useNotificationStore';

type ReportType = '생산성' | '품질' | '출하';
type ReportPeriod = 'daily' | 'weekly' | 'monthly';

const REPORT_TYPE_OPTIONS = [
  { value: '생산성', label: '생산성' },
  { value: '품질', label: '품질' },
  { value: '출하', label: '출하' },
];

const PERIOD_OPTIONS = [
  { value: 'daily', label: '일간' },
  { value: 'weekly', label: '주간' },
  { value: 'monthly', label: '월간' },
];

// Production report data
const productionSummary = [
  { label: '총 계획 생산량', target: '22,000 kg', actual: '20,736 kg', rate: '94.2%', diff: '+2.1%' },
  { label: 'OEE (설비종합효율)', target: '90.0%', actual: '87.5%', rate: '97.2%', diff: '+1.3%' },
  { label: '불량률', target: '3.0%', actual: '2.8%', rate: '목표달성', diff: '-0.5%' },
  { label: '시간당 생산량', target: '138 kg/h', actual: '130 kg/h', rate: '94.2%', diff: '+1.8%' },
];

const processProductionData = [
  { process: '원료입고', qty: 22000 },
  { process: '선별', qty: 21200 },
  { process: '절임', qty: 20800 },
  { process: '양념혼합', qty: 20500 },
  { process: '발효', qty: 20200 },
  { process: '포장', qty: 20736 },
];

const operatorData = [
  { name: '김철수', planned: 5500, actual: 5250, rate: '95.5%' },
  { name: '이영희', planned: 5500, actual: 5380, rate: '97.8%' },
  { name: '박민준', planned: 5500, actual: 5100, rate: '92.7%' },
  { name: '최수진', planned: 5500, actual: 5006, rate: '91.0%' },
];

// Quality report data
const qualityWeeklyTrend = [
  { week: '3/30주', passRate: 96.8 },
  { week: '4/1주', passRate: 97.1 },
  { week: '4/2주', passRate: 97.5 },
  { week: '4/3주', passRate: 97.2 },
];

const qualityDefectDist = [
  { type: '외관불량', count: 35, pct: '35%' },
  { type: '중량불량', count: 28, pct: '28%' },
  { type: 'pH불량', count: 22, pct: '22%' },
  { type: '염도불량', count: 10, pct: '10%' },
  { type: '기타', count: 5, pct: '5%' },
];

// Shipment report data
const shipmentByPartner = [
  { partner: '이마트', qty: 4500 },
  { partner: '롯데마트', qty: 3800 },
  { partner: '홈플러스', qty: 3200 },
  { partner: '쿠팡', qty: 5100 },
  { partner: '마켓컬리', qty: 2800 },
  { partner: '기타', qty: 1336 },
];

export default function KpiReportsPage() {
  const [reportType, setReportType] = useState<ReportType>('생산성');
  const [period, setPeriod] = useState<ReportPeriod>('monthly');
  const [startDate, setStartDate] = useState('2026-04-01');
  const [endDate, setEndDate] = useState('2026-04-25');

  const handleDownload = () => {
    notify.success('리포트 다운로드를 시작합니다.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">KPI 리포트</h1>
        <Button leftIcon={<Download className="h-4 w-4" />} onClick={handleDownload}>
          리포트 다운로드
        </Button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-end gap-3 p-4 bg-white rounded-xl border border-gray-200">
        <div className="w-36">
          <label className="block text-xs font-medium text-gray-600 mb-1">리포트 유형</label>
          <Select
            options={REPORT_TYPE_OPTIONS}
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
          />
        </div>
        <div className="w-32">
          <label className="block text-xs font-medium text-gray-600 mb-1">기간</label>
          <Select
            options={PERIOD_OPTIONS}
            value={period}
            onChange={(e) => setPeriod(e.target.value as ReportPeriod)}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">시작일</label>
          <Input
            type="date"
            className="w-40"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <span className="flex items-center pb-1 text-gray-400 text-sm">~</span>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">종료일</label>
          <Input
            type="date"
            className="w-40"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <Button variant="outline" className="self-end">조회</Button>
      </div>

      {/* Production report */}
      {reportType === '생산성' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>생산성 종합 요약</CardTitle>
            </CardHeader>
            <CardContent>
              <TableContainer>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>지표</TableHead>
                      <TableHead>목표</TableHead>
                      <TableHead>실적</TableHead>
                      <TableHead>달성률</TableHead>
                      <TableHead>전기대비</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {productionSummary.map((row) => (
                      <TableRow key={row.label}>
                        <TableCell className="font-medium">{row.label}</TableCell>
                        <TableCell>{row.target}</TableCell>
                        <TableCell>{row.actual}</TableCell>
                        <TableCell>
                          <span className="font-medium text-brand">{row.rate}</span>
                        </TableCell>
                        <TableCell>
                          <span className={row.diff.startsWith('+') ? 'text-green-600' : 'text-red-500'}>
                            {row.diff}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>공정별 생산량</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={processProductionData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}K`} />
                    <YAxis type="category" dataKey="process" tick={{ fontSize: 12 }} width={64} />
                    <Tooltip formatter={(v: number) => [`${v.toLocaleString()} kg`, '생산량']} />
                    <Bar dataKey="qty" name="생산량" fill="#E8563A" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>작업자별 생산 실적</CardTitle>
              </CardHeader>
              <CardContent>
                <TableContainer>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>작업자</TableHead>
                        <TableHead>계획 (kg)</TableHead>
                        <TableHead>실적 (kg)</TableHead>
                        <TableHead>달성률</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {operatorData.map((row) => (
                        <TableRow key={row.name}>
                          <TableCell className="font-medium">{row.name}</TableCell>
                          <TableCell>{row.planned.toLocaleString()}</TableCell>
                          <TableCell>{row.actual.toLocaleString()}</TableCell>
                          <TableCell>
                            <span className={`font-medium ${parseFloat(row.rate) >= 95 ? 'text-green-600' : 'text-amber-600'}`}>
                              {row.rate}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Quality report */}
      {reportType === '품질' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { label: '총 검사건수', value: '312건' },
              { label: '합격률', value: '97.3%' },
              { label: '불합격건수', value: '8건' },
              { label: '클레임 발생', value: '1건' },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                <p className="text-sm text-gray-500 mb-2">{kpi.label}</p>
                <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>주별 합격률 추이</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={qualityWeeklyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                    <YAxis domain={[95, 100]} unit="%" tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number) => [`${v}%`, '합격률']} />
                    <Line type="monotone" dataKey="passRate" name="합격률" stroke="#22C55E" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>불량유형별 분포</CardTitle>
              </CardHeader>
              <CardContent>
                <TableContainer>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>불량유형</TableHead>
                        <TableHead>건수</TableHead>
                        <TableHead>비율</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {qualityDefectDist.map((row) => (
                        <TableRow key={row.type}>
                          <TableCell className="font-medium">{row.type}</TableCell>
                          <TableCell>{row.count}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-full bg-gray-200 rounded-full h-2 w-24">
                                <div
                                  className="h-2 rounded-full bg-brand"
                                  style={{ width: row.pct }}
                                />
                              </div>
                              <span className="text-sm text-gray-600 w-8">{row.pct}</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Shipment report */}
      {reportType === '출하' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { label: '출하건수', value: '84건' },
              { label: '총 출하량', value: '20,736 kg' },
              { label: '거래처 수', value: '6곳' },
              { label: '정시납기율', value: '98.1%' },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                <p className="text-sm text-gray-500 mb-2">{kpi.label}</p>
                <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
              </div>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>거래처별 출하량</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={shipmentByPartner}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="partner" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}K`} />
                  <Tooltip formatter={(v: number) => [`${v.toLocaleString()} kg`, '출하량']} />
                  <Bar dataKey="qty" name="출하량" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
