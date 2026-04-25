'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  TableContainer,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

interface OptimizationCard {
  title: string;
  recommended: string;
  current: string;
  status: 'normal' | 'warning';
  confidence: number;
}

interface Recommendation {
  id: string;
  title: string;
  expectedEffect: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  applied: boolean;
}

const optimizationCards: OptimizationCard[] = [
  {
    title: '최적 발효온도',
    recommended: '3.5 ~ 4.5°C',
    current: '현재 평균: 4.2°C',
    status: 'normal',
    confidence: 92,
  },
  {
    title: '최적 절임시간',
    recommended: '4 ~ 6시간',
    current: '현재 평균: 5.2시간',
    status: 'normal',
    confidence: 89,
  },
  {
    title: '최적 발효기간',
    recommended: '48 ~ 72시간',
    current: '현재 평균: 60시간',
    status: 'normal',
    confidence: 95,
  },
];

const efficiencyTrend = [
  { date: '04/19', achievement: 82, defect: 3.2, oee: 75 },
  { date: '04/20', achievement: 85, defect: 2.8, oee: 78 },
  { date: '04/21', achievement: 79, defect: 4.1, oee: 72 },
  { date: '04/22', achievement: 88, defect: 2.5, oee: 80 },
  { date: '04/23', achievement: 91, defect: 2.1, oee: 83 },
  { date: '04/24', achievement: 87, defect: 2.9, oee: 79 },
  { date: '04/25', achievement: 78, defect: 3.5, oee: 71 },
];

const recommendations: Recommendation[] = [
  { id: '1', title: '발효탱크-01 온도 설정값 0.3°C 낮춤', expectedEffect: '품질 A등급 비율 +5%', priority: 'HIGH', applied: false },
  { id: '2', title: '절임수 염도 0.1% 조정 권고', expectedEffect: '열무김치 불량률 -2%', priority: 'MEDIUM', applied: false },
  { id: '3', title: '오후 생산 라인 가동률 조정', expectedEffect: 'OEE +3% 예상', priority: 'MEDIUM', applied: true },
  { id: '4', title: '포장기-01 PM 주기 단축 (30일→21일)', expectedEffect: '설비 가동 중단 -15%', priority: 'LOW', applied: false },
];

function getPriorityBadge(priority: Recommendation['priority']) {
  switch (priority) {
    case 'HIGH':
      return <Badge variant="danger">HIGH</Badge>;
    case 'MEDIUM':
      return <Badge variant="warning">MEDIUM</Badge>;
    case 'LOW':
      return <Badge variant="default">LOW</Badge>;
  }
}

export default function AiAgentProductionPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">AI 생산 최적화</h1>
        <p className="text-sm text-gray-500 mt-1">데이터 기반 공정 조건 최적화 추천</p>
      </div>

      {/* Section 1: Optimization recommendation cards */}
      <div>
        <h2 className="text-base font-semibold text-gray-700 mb-3">최적 공정 조건 추천</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {optimizationCards.map((card) => (
            <Card key={card.title}>
              <CardHeader>
                <CardTitle className="text-sm">{card.title}</CardTitle>
              </CardHeader>
              <CardContent className="pt-2 space-y-3">
                <div>
                  <p className="text-xs text-gray-500">추천 범위</p>
                  <p className="text-lg font-bold text-brand mt-0.5">{card.recommended}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">{card.current}</p>
                  <Badge variant={card.status === 'normal' ? 'success' : 'warning'} dot>
                    {card.status === 'normal' ? '정상' : '주의'}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">신뢰도</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 rounded-full"
                        style={{ width: `${card.confidence}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold text-gray-700">{card.confidence}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Section 2: Production efficiency trend */}
      <Card>
        <CardHeader>
          <CardTitle>생산 효율 추이 (최근 7일)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={efficiencyTrend} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} unit="%" domain={[0, 100]} />
              <Tooltip formatter={(v: number) => [`${v}%`]} />
              <Legend />
              <Line
                type="monotone"
                dataKey="achievement"
                name="달성률(%)"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="defect"
                name="불량률(%)"
                stroke="#ef4444"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="oee"
                name="OEE(%)"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Section 3: Improvement recommendations table */}
      <Card>
        <CardHeader>
          <CardTitle>개선 추천 사항</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>추천사항</TableHead>
                  <TableHead>예상효과</TableHead>
                  <TableHead>우선순위</TableHead>
                  <TableHead>적용여부</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recommendations.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.title}</TableCell>
                    <TableCell className="text-sm text-green-600">{r.expectedEffect}</TableCell>
                    <TableCell>{getPriorityBadge(r.priority)}</TableCell>
                    <TableCell>
                      {r.applied ? (
                        <Badge variant="success" dot>적용됨</Badge>
                      ) : (
                        <Badge variant="default" dot>미적용</Badge>
                      )}
                    </TableCell>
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
