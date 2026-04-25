'use client';

import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useQualityPredictions } from '@/features/ai-agent/api';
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
import { SkeletonTable } from '@/components/ui/loading';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';

interface MockPrediction {
  id: string;
  lotNumber: string;
  itemName: string;
  predictedAt: string;
  predictedGrade: 'A' | 'B' | 'C' | 'FAIL';
  confidence: number;
  factors: string[];
  actualGrade: string | null;
}

const mockPredictions: MockPrediction[] = [
  { id: '1', lotNumber: 'FERM-20260425-001', itemName: '포기김치(5kg)', predictedAt: '2026-04-25T10:00:00Z', predictedGrade: 'A', confidence: 94.2, factors: ['발효온도 최적', '절임시간 준수', 'pH 정상'], actualGrade: null },
  { id: '2', lotNumber: 'FERM-20260425-002', itemName: '깍두기(3kg)', predictedAt: '2026-04-25T10:05:00Z', predictedGrade: 'B', confidence: 87.5, factors: ['절임시간 초과', '온도 약간 높음'], actualGrade: null },
  { id: '3', lotNumber: 'FERM-20260424-001', itemName: '열무김치(2kg)', predictedAt: '2026-04-24T09:00:00Z', predictedGrade: 'A', confidence: 96.1, factors: ['모든 지표 정상'], actualGrade: 'A' },
];

const shapData = [
  { factor: '발효온도', importance: 0.35 },
  { factor: '절임시간', importance: 0.28 },
  { factor: 'pH 변화율', importance: 0.18 },
  { factor: '원재료 등급', importance: 0.12 },
  { factor: '염도', importance: 0.07 },
];

const SHAP_COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#6b7280'];

function getGradeBadge(grade: MockPrediction['predictedGrade']) {
  switch (grade) {
    case 'A':
      return <Badge variant="success" dot>A등급</Badge>;
    case 'B':
      return <Badge variant="brand" dot>B등급</Badge>;
    case 'C':
      return <Badge variant="warning" dot>C등급</Badge>;
    case 'FAIL':
      return <Badge variant="danger" dot>불합격</Badge>;
  }
}

export default function AiAgentQualityPage() {
  const { data, isLoading } = useQualityPredictions();

  const predictions: MockPrediction[] = data?.data?.length
    ? data.data.map((p) => ({
        id: p.id,
        lotNumber: p.lotNumber,
        itemName: p.lotNumber,
        predictedAt: p.predictedAt,
        predictedGrade: p.predictedGrade,
        confidence: p.confidence,
        factors: p.factors,
        actualGrade: p.actualGrade ?? null,
      }))
    : mockPredictions;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">AI 품질 예측</h1>
        <p className="text-sm text-gray-500 mt-1">
          ML 기반 발효 품질 등급 예측 (Random Forest / XGBoost / LSTM)
        </p>
      </div>

      {/* Section 1: KPI cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">예측 정확도</p>
            <p className="mt-1 text-2xl font-bold text-green-600">94.2%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">이번달 예측 건수</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">48건</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">실제일치율</p>
            <p className="mt-1 text-2xl font-bold text-blue-600">91.7%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">오차율</p>
            <p className="mt-1 text-2xl font-bold text-amber-500">8.3%</p>
          </CardContent>
        </Card>
      </div>

      {/* Section 2: Predictions table */}
      <Card>
        <CardHeader>
          <CardTitle>품질 예측 결과</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6">
              <SkeletonTable rows={3} cols={7} />
            </div>
          ) : (
            <TableContainer>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>LOT번호</TableHead>
                    <TableHead>품목명</TableHead>
                    <TableHead>예측일시</TableHead>
                    <TableHead>예측등급</TableHead>
                    <TableHead>신뢰도(%)</TableHead>
                    <TableHead>영향요인 TOP3</TableHead>
                    <TableHead>실제등급</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {predictions.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs font-medium text-gray-900">
                        {p.lotNumber}
                      </TableCell>
                      <TableCell>{p.itemName}</TableCell>
                      <TableCell className="text-xs">
                        {format(new Date(p.predictedAt), 'yyyy.MM.dd HH:mm', { locale: ko })}
                      </TableCell>
                      <TableCell>{getGradeBadge(p.predictedGrade)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-green-500 rounded-full"
                              style={{ width: `${p.confidence}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">{p.confidence}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {p.factors.map((f, i) => (
                            <span
                              key={i}
                              className="inline-block rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        {p.actualGrade ? (
                          <Badge variant={p.actualGrade === p.predictedGrade ? 'success' : 'danger'}>
                            {p.actualGrade}등급
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Section 3: SHAP feature importance */}
      <Card>
        <CardHeader>
          <CardTitle>SHAP 영향요인 분석</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-gray-500 mb-4">
            품질 예측에 영향을 미치는 상위 5개 요인 (특성 중요도)
          </p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={shapData}
              layout="vertical"
              margin={{ top: 5, right: 40, left: 80, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
                tick={{ fontSize: 12 }}
              />
              <YAxis type="category" dataKey="factor" tick={{ fontSize: 12 }} width={80} />
              <Tooltip formatter={(v: number) => [`${(v * 100).toFixed(1)}%`, '중요도']} />
              <Bar dataKey="importance" name="중요도" radius={[0, 4, 4, 0]}>
                {shapData.map((_, index) => (
                  <Cell key={index} fill={SHAP_COLORS[index % SHAP_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
