'use client';

import { useState } from 'react';
import { Pencil, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type TabKey = 'alerts' | 'quality' | 'system';

interface AlertRow {
  id: string;
  eventType: string;
  threshold: string;
  recipients: string;
  isActive: boolean;
}

const initialAlerts: AlertRow[] = [
  { id: '1', eventType: '이상감지 HIGH', threshold: '0.85', recipients: '관리자, 공장장', isActive: true },
  { id: '2', eventType: '이상감지 CRITICAL', threshold: '0.95', recipients: '관리자, 공장장, 품질담당', isActive: true },
  { id: '3', eventType: '재고 부족', threshold: '20%', recipients: '공장장, 작업자', isActive: true },
  { id: '4', eventType: '발효 완료 임박', threshold: '24시간', recipients: '공장장, 작업자', isActive: true },
  { id: '5', eventType: 'HACCP 이탈', threshold: '기준 초과', recipients: '관리자, 품질담당', isActive: true },
];

interface QualityForm {
  phMin: string;
  phMax: string;
  salinityMin: string;
  salinityMax: string;
  tempMin: string;
  tempMax: string;
  ccp01Min: string;
  ccp01Max: string;
  ccp02Min: string;
  ccp02Max: string;
}

const defaultQuality: QualityForm = {
  phMin: '4.2', phMax: '4.8',
  salinityMin: '1.5', salinityMax: '3.0',
  tempMin: '0', tempMax: '10',
  ccp01Min: '2.0', ccp01Max: '3.5',
  ccp02Min: '0', ccp02Max: '10',
};

function TabButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
        active
          ? 'border-brand-500 text-brand-700'
          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
      }`}
    >
      {label}
    </button>
  );
}

function StatusDot({ ok }: { ok: boolean }) {
  return (
    <span
      className={`inline-block h-2 w-2 rounded-full mr-1.5 ${ok ? 'bg-green-500' : 'bg-red-500'}`}
    />
  );
}

export default function AdminSystemPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('alerts');
  const [alerts, setAlerts] = useState<AlertRow[]>(initialAlerts);
  const [editingAlertId, setEditingAlertId] = useState<string | null>(null);
  const [editAlertDraft, setEditAlertDraft] = useState<Partial<AlertRow>>({});
  const [quality, setQuality] = useState<QualityForm>(defaultQuality);

  function startEditAlert(row: AlertRow) {
    setEditingAlertId(row.id);
    setEditAlertDraft({ threshold: row.threshold, recipients: row.recipients, isActive: row.isActive });
  }

  function saveAlert(id: string) {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...editAlertDraft } : a))
    );
    setEditingAlertId(null);
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">시스템 설정</h1>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-0">
          <TabButton label="알림 설정" active={activeTab === 'alerts'} onClick={() => setActiveTab('alerts')} />
          <TabButton label="품질 기준" active={activeTab === 'quality'} onClick={() => setActiveTab('quality')} />
          <TabButton label="시스템 정보" active={activeTab === 'system'} onClick={() => setActiveTab('system')} />
        </div>
      </div>

      {/* Tab: 알림 설정 */}
      {activeTab === 'alerts' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">이벤트 알림 설정</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">이벤트 유형</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">임계값</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">수신자</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">활성여부</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">액션</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.map((row) =>
                    editingAlertId === row.id ? (
                      <tr key={row.id} className="border-b border-gray-100 bg-blue-50">
                        <td className="px-4 py-3 font-medium">{row.eventType}</td>
                        <td className="px-4 py-3">
                          <Input
                            value={editAlertDraft.threshold ?? ''}
                            onChange={(e) =>
                              setEditAlertDraft((d) => ({ ...d, threshold: e.target.value }))
                            }
                            className="h-8 w-28"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            value={editAlertDraft.recipients ?? ''}
                            onChange={(e) =>
                              setEditAlertDraft((d) => ({ ...d, recipients: e.target.value }))
                            }
                            className="h-8 w-48"
                          />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={editAlertDraft.isActive ?? row.isActive}
                            onChange={(e) =>
                              setEditAlertDraft((d) => ({ ...d, isActive: e.target.checked }))
                            }
                            className="h-4 w-4 rounded border-gray-300"
                          />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex justify-center gap-1">
                            <Button size="sm" onClick={() => saveAlert(row.id)}>저장</Button>
                            <Button size="sm" variant="outline" onClick={() => setEditingAlertId(null)}>취소</Button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{row.eventType}</td>
                        <td className="px-4 py-3 text-gray-600">{row.threshold}</td>
                        <td className="px-4 py-3 text-gray-600">{row.recipients}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              row.isActive
                                ? 'bg-green-50 text-green-700 border border-green-200'
                                : 'bg-gray-100 text-gray-500 border border-gray-200'
                            }`}
                          >
                            {row.isActive ? '활성' : '비활성'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Pencil className="h-3 w-3" />}
                            onClick={() => startEditAlert(row)}
                          >
                            수정
                          </Button>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab: 품질 기준 */}
      {activeTab === 'quality' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">품질 기준값 설정</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* pH */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">pH 기준</h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">최소</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={quality.phMin}
                      onChange={(e) => setQuality((q) => ({ ...q, phMin: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">최대</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={quality.phMax}
                      onChange={(e) => setQuality((q) => ({ ...q, phMax: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              {/* 염도 */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">염도(%) 기준</h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">최소</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={quality.salinityMin}
                      onChange={(e) => setQuality((q) => ({ ...q, salinityMin: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">최대</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={quality.salinityMax}
                      onChange={(e) => setQuality((q) => ({ ...q, salinityMax: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              {/* 발효온도 */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">발효온도(°C) 기준</h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">최소</label>
                    <Input
                      type="number"
                      value={quality.tempMin}
                      onChange={(e) => setQuality((q) => ({ ...q, tempMin: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">최대</label>
                    <Input
                      type="number"
                      value={quality.tempMax}
                      onChange={(e) => setQuality((q) => ({ ...q, tempMax: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              {/* HACCP */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">HACCP CCP 기준</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-500 mb-2">CCP-01 절임소금농도 (%)</p>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        step="0.1"
                        value={quality.ccp01Min}
                        onChange={(e) => setQuality((q) => ({ ...q, ccp01Min: e.target.value }))}
                        className="w-28"
                      />
                      <span className="text-gray-400 text-sm">~</span>
                      <Input
                        type="number"
                        step="0.1"
                        value={quality.ccp01Max}
                        onChange={(e) => setQuality((q) => ({ ...q, ccp01Max: e.target.value }))}
                        className="w-28"
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-2">CCP-02 발효온도 (°C)</p>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={quality.ccp02Min}
                        onChange={(e) => setQuality((q) => ({ ...q, ccp02Min: e.target.value }))}
                        className="w-28"
                      />
                      <span className="text-gray-400 text-sm">~</span>
                      <Input
                        type="number"
                        value={quality.ccp02Max}
                        onChange={(e) => setQuality((q) => ({ ...q, ccp02Max: e.target.value }))}
                        className="w-28"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Button>저장</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab: 시스템 정보 */}
      {activeTab === 'system' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">시스템 버전</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <InfoRow label="시스템 버전" value="KImchi AI MES v1.0.0" />
              <InfoRow label="배포 환경" value="Development" />
              <InfoRow label="마지막 업데이트" value="2026-04-25" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">연결 상태</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">DB 연결 상태</span>
                <span className="flex items-center text-green-600 font-medium">
                  <StatusDot ok={true} />연결됨
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">API 서버</span>
                <div className="text-right">
                  <p className="text-xs text-gray-400 mb-0.5">http://localhost:4000</p>
                  <span className="flex items-center justify-end text-green-600 font-medium">
                    <StatusDot ok={true} />연결됨
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">AI 서비스</span>
                <div className="text-right">
                  <p className="text-xs text-gray-400 mb-0.5">http://localhost:8000</p>
                  <span className="flex items-center justify-end text-green-600 font-medium">
                    <StatusDot ok={true} />연결됨
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">데이터 관리</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">데이터 백업</span>
                <span className="flex items-center gap-1 text-red-600 font-medium">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  미설정
                </span>
              </div>
              <p className="text-xs text-gray-400">
                자동 백업이 설정되지 않았습니다. 데이터 보호를 위해 백업 스케줄을 구성하세요.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-gray-600">{label}</span>
      <span className="font-medium text-gray-900">{value}</span>
    </div>
  );
}
