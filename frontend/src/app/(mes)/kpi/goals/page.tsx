'use client';

import { useState } from 'react';
import { Plus, Edit2, Check, X } from 'lucide-react';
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
import { notify } from '@/stores/useNotificationStore';

interface KpiGoalRow {
  id: string;
  metric: string;
  label: string;
  target: number;
  unit: string;
  period: string;
  currentRate: number;
  isActive: boolean;
}

const initialGoals: KpiGoalRow[] = [
  { id: '1', metric: 'production_achievement', label: '생산 달성률', target: 95, unit: '%', period: 'monthly', currentRate: 94.2, isActive: true },
  { id: '2', metric: 'oee', label: 'OEE (설비종합효율)', target: 90, unit: '%', period: 'monthly', currentRate: 87.5, isActive: true },
  { id: '3', metric: 'defect_rate', label: '불량률', target: 3, unit: '%', period: 'monthly', currentRate: 2.8, isActive: true },
  { id: '4', metric: 'quality_pass_rate', label: '품질 합격률', target: 98, unit: '%', period: 'monthly', currentRate: 97.3, isActive: true },
  { id: '5', metric: 'otd_rate', label: '정시납기율', target: 99, unit: '%', period: 'monthly', currentRate: 98.1, isActive: true },
  { id: '6', metric: 'claim_rate', label: '클레임 발생률', target: 0.5, unit: '%', period: 'monthly', currentRate: 0.2, isActive: true },
];

function getAchievementStatus(current: number, target: number, isLowerBetter = false) {
  const ratio = isLowerBetter ? target / current : current / target;
  if (ratio >= 1) return { color: 'text-green-600', bg: 'bg-green-100', label: '목표달성' };
  if (ratio >= 0.95) return { color: 'text-amber-600', bg: 'bg-amber-100', label: '근접' };
  return { color: 'text-red-500', bg: 'bg-red-100', label: '미달' };
}

function getProgressColor(current: number, target: number, isLowerBetter = false) {
  const ratio = isLowerBetter ? target / current : current / target;
  if (ratio >= 1) return 'bg-green-500';
  if (ratio >= 0.95) return 'bg-amber-400';
  return 'bg-red-500';
}

export default function KpiGoalsPage() {
  const [goals, setGoals] = useState<KpiGoalRow[]>(initialGoals);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newGoal, setNewGoal] = useState({ label: '', target: '', unit: '%', period: 'monthly' });

  const lowerBetterMetrics = new Set(['defect_rate', 'claim_rate']);

  const startEdit = (goal: KpiGoalRow) => {
    setEditingId(goal.id);
    setEditValue(String(goal.target));
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue('');
  };

  const saveEdit = (id: string) => {
    const val = parseFloat(editValue);
    if (isNaN(val) || val <= 0) {
      notify.error('유효한 목표값을 입력하세요.');
      return;
    }
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, target: val } : g)));
    setEditingId(null);
    notify.success('KPI 목표가 저장되었습니다.', 'KPI 목표');
  };

  const addGoal = () => {
    if (!newGoal.label || !newGoal.target) {
      notify.error('지표명과 목표값을 입력하세요.');
      return;
    }
    const id = String(Date.now());
    setGoals((prev) => [
      ...prev,
      {
        id,
        metric: newGoal.label.toLowerCase().replace(/\s+/g, '_'),
        label: newGoal.label,
        target: parseFloat(newGoal.target),
        unit: newGoal.unit,
        period: newGoal.period,
        currentRate: 0,
        isActive: true,
      },
    ]);
    setNewGoal({ label: '', target: '', unit: '%', period: 'monthly' });
    setShowAddForm(false);
    notify.success('KPI 목표가 추가되었습니다.', 'KPI 목표');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">KPI 목표 설정</h1>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowAddForm(!showAddForm)}>
          새 KPI 목표 추가
        </Button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle>새 KPI 목표 등록</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">지표명</label>
                <Input
                  placeholder="예: 재고 회전율"
                  className="w-48"
                  value={newGoal.label}
                  onChange={(e) => setNewGoal((p) => ({ ...p, label: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">목표값</label>
                <Input
                  type="number"
                  placeholder="예: 95"
                  className="w-28"
                  value={newGoal.target}
                  onChange={(e) => setNewGoal((p) => ({ ...p, target: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">단위</label>
                <Input
                  placeholder="%"
                  className="w-20"
                  value={newGoal.unit}
                  onChange={(e) => setNewGoal((p) => ({ ...p, unit: e.target.value }))}
                />
              </div>
              <Button onClick={addGoal}>저장</Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>취소</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Goals table */}
      <Card>
        <CardContent className="pt-6">
          <TableContainer>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>KPI 지표</TableHead>
                  <TableHead>현재 목표값</TableHead>
                  <TableHead>단위</TableHead>
                  <TableHead>기간</TableHead>
                  <TableHead className="w-48">현재 달성률</TableHead>
                  <TableHead>달성 상태</TableHead>
                  <TableHead>활성여부</TableHead>
                  <TableHead>수정</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {goals.map((goal) => {
                  const isLower = lowerBetterMetrics.has(goal.metric);
                  const status = getAchievementStatus(goal.currentRate, goal.target, isLower);
                  const progressColor = getProgressColor(goal.currentRate, goal.target, isLower);
                  const progressPct = isLower
                    ? Math.min((goal.target / Math.max(goal.currentRate, 0.01)) * 100, 100)
                    : Math.min((goal.currentRate / goal.target) * 100, 100);

                  return (
                    <TableRow key={goal.id}>
                      <TableCell className="font-medium">{goal.label}</TableCell>
                      <TableCell>
                        {editingId === goal.id ? (
                          <Input
                            type="number"
                            className="w-24 h-8 text-sm"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            autoFocus
                          />
                        ) : (
                          <span className="font-semibold text-gray-900">{goal.target}</span>
                        )}
                      </TableCell>
                      <TableCell>{goal.unit}</TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600">
                          {goal.period === 'monthly' ? '월간' : goal.period === 'weekly' ? '주간' : '일간'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-gray-600">
                            <span>현재 {goal.currentRate}{goal.unit}</span>
                            <span>{progressPct.toFixed(0)}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${progressColor}`}
                              style={{ width: `${Math.min(progressPct, 100)}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.bg} ${status.color}`}>
                          {status.label}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center gap-1 text-xs font-medium ${goal.isActive ? 'text-green-600' : 'text-gray-400'}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${goal.isActive ? 'bg-green-500' : 'bg-gray-300'}`} />
                          {goal.isActive ? '활성' : '비활성'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {editingId === goal.id ? (
                          <div className="flex items-center gap-1">
                            <Button size="sm" className="h-7 px-2" onClick={() => saveEdit(goal.id)}>
                              <Check className="h-3.5 w-3.5" />
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 px-2" onClick={cancelEdit}>
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7"
                            leftIcon={<Edit2 className="h-3.5 w-3.5" />}
                            onClick={() => startEdit(goal)}
                          >
                            수정
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </div>
  );
}
