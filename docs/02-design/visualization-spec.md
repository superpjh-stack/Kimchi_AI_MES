# 꽃순이김치 AI MES — 데이터 시각화 설계 명세

**작성일:** 2026-04-24
**작성자:** Frontend Architect Agent
**Phase:** 3 (Mockup) — Phase 5/6 구현 전환 예정

---

## 1. 설계 원칙

| 원칙 | 적용 내용 |
|------|-----------|
| 고령 친화 | 최소 폰트 14px, 고대비 색상, 아이콘+텍스트 병행 |
| 공장 환경 | 1920x1080 PC 주력, 강한 조명 대비 색상 |
| 실시간 우선 | WebSocket 실시간 / TanStack Query 폴링 이중화 |
| 정보 계층 | 위험→경고→정상 순서로 시선 유도 |

---

## 2. 디자인 토큰 (색상 로직)

| 상태 | 색상 코드 | 배경 | 적용 기준 |
|------|----------|------|-----------|
| 정상 | `#16a34a` | `#dcfce7` | 목표 달성, 정상범위 내 |
| 경고 | `#d97706` | `#fef3c7` | 임계치 접근, 주의 필요 |
| 위험 | `#dc2626` | `#fee2e2` | 기준 초과, 즉시 조치 |
| 중립 | `#64748b` | `#f1f5f9` | 비활성, 해결됨 |

---

## 3. KPI 카드 설계

### 3-1. 오늘 생산량 / 목표 달성률

| 항목 | 스펙 |
|------|------|
| 데이터 출처 | PostgreSQL `production_records` 테이블, 시간별 집계 |
| 갱신 주기 | 5분 폴링 (TanStack Query `refetchInterval: 300000`) |
| 표시 값 | 누적 생산량(kg), 목표 달성률(%), 목표 생산량 |
| 색상 로직 | 달성률 ≥90%: 정상 / 70-89%: 경고 / <70%: 위험 |
| 부가 요소 | 스파크라인(8시간 추이), 전일 대비 증감 |
| Recharts 컴포넌트 | `SparklineChart` — 경량 SVG 직접 구현 |

### 3-2. 불량률 트렌드

| 항목 | 스펙 |
|------|------|
| 데이터 출처 | PostgreSQL `quality_inspections`, 배치 단위 집계 |
| 갱신 주기 | 배치 완료 이벤트 (WebSocket `production:update`) |
| 표시 값 | 오늘 불량률(%), 7일 미니 바차트 |
| 색상 로직 | ≤2%: 정상 / 2-5%: 경고 / >5%: 위험 |
| Recharts 컴포넌트 | 인라인 SVG 또는 `<BarChart barSize={8}>` |

### 3-3. 재고 소진 예상일

| 항목 | 스펙 |
|------|------|
| 데이터 출처 | PostgreSQL `inventory_levels` + 일평균 소비량 계산 |
| 갱신 주기 | 실시간 (출고 트랜잭션 발생 시 WebSocket `inventory:update`) |
| 표시 값 | 원자재별 D-Day 배지 (배추/고춧가루/마늘/소금) |
| 색상 로직 | D>7: 정상 / D4-7: 경고 / D≤3: 위험 |
| 정렬 | 소진 임박 순 내림차순 |

### 3-4. AI 이상감지 현황

| 항목 | 스펙 |
|------|------|
| 데이터 출처 | InfluxDB `sensor_anomalies` measurement |
| 갱신 주기 | 실시간 WebSocket (`anomaly:alert` topic) |
| 표시 값 | 활성 알림 수, 센서 상태 도트 그리드, 최근 알림 2건 |
| 색상 로직 | 0건: 정상 / 1-2건: 경고 / ≥3건: 위험 |
| AI 정보 | 센서명, 이상값, 정상범위, 신뢰도% 표시 |

---

## 4. 생산 현황 실시간 차트

### 4-1. 시간대별 생산량 라인 차트

```
Recharts: ComposedChart
- Line (목표 누적): stroke="#94a3b8", strokeDasharray="5 5"
- Area (실적 누적): stroke="#3b82f6", fill 반투명
- ReferenceLine (현재시간): stroke="#ef4444", strokeDasharray="3 3"
- XAxis: 시간 레이블 (06:00 ~ 17:00)
- YAxis: 누적 kg
- Tooltip: 목표/실적 동시 표시
- 미래 데이터: null 처리 → 자동 절단
```

**데이터 스펙:**
```typescript
interface HourlyProductionPoint {
  hour: string         // "09:00"
  target: number       // 시간별 목표
  actual: number | null // 미래는 null
  cumTarget: number
  cumActual: number | null
}
```

### 4-2. 공정별 가동률 바 차트

```
Recharts: BarChart (layout="vertical")
- Bar: barSize=20, Cell 별 색상 (달성/미달 분기)
- ReferenceLine: x=85 (목표 가동률)
- YAxis: 공정명 (세척/절임/양념혼합/포장/숙성/검수)
- XAxis: 0~100%
- 색상: ≥85%: #3b82f6 / 60-84%: #f59e0b / <60%: #ef4444
```

**데이터 스펙:**
```typescript
interface ProcessUtilization {
  process: string      // "세척"
  utilization: number  // 0-100
  targetUtilization: number
  status: 'normal' | 'warning' | 'danger'
  equipment: string    // "세척기 A/B"
}
```

### 4-3. 불량 유형별 파이 차트

```
Recharts: PieChart (Doughnut 스타일)
- Pie: innerRadius="55%", outerRadius="80%", paddingAngle=3
- Cell: 유형별 고정 색상
- Label: 10% 이상만 표시 (좁은 공간 고려)
- CustomTooltip: 유형명, 건수, 비율 표시
```

---

## 5. AI 이상감지 시각화

### 5-1. 센서 실시간 라인 차트 (정상범위 밴드)

```
Recharts: ComposedChart
- ReferenceArea (정상범위): y1=normalMin, y2=normalMax, fill 연초록
- ReferenceArea (경고범위): y1=normalMax, y2=warningMax, fill 연노랑
- Line (센서값): CustomDot 컴포넌트로 상태별 점 색상 분기
- 실시간 업데이트: useWebSocket('sensor:data') → setData(prev => [...prev.slice(-60), newPoint])
```

**CustomDot 상태 분기:**
```typescript
const getPointColor = (value: number, normalRange: [number, number]) => {
  if (value > normalRange[1]) return '#ef4444'  // 위험
  if (value > normalRange[1] * 0.9) return '#f59e0b'  // 경고
  return '#22c55e'  // 정상
}
```

### 5-2. 이상 발생 타임라인

- 컴포넌트: `AnomalyTimeline.tsx` — CSS 기반 타임라인, 차트 라이브러리 불필요
- 상태 배지: `severity-badge` (danger/warning/resolved)
- 정렬: 최신 이벤트 상단
- 데이터: WebSocket + React Query 혼합 (초기: REST, 업데이트: WS)

### 5-3. 이상 유형 히트맵 (시간대 × 설비)

```
구현: Custom SVG 또는 HTML Table + CSS 색상 계층
- 행: 설비 (세척기/절임조/혼합기/포장기/숙성실)
- 열: 시간대 (2시간 단위)
- 셀 색상: 0건 → #f8fafc / 1건 → #fef9c3 / 2건 → #fde68a / 3+건 → #fca5a5
- 데이터 출처: InfluxDB GROUP BY time(2h), equipment
- Recharts 대안: react-d3-heatmap 또는 커스텀 SVG
```

**InfluxDB 쿼리 패턴:**
```flux
from(bucket: "mes-sensors")
  |> range(start: today())
  |> filter(fn: (r) => r._measurement == "sensor_anomalies")
  |> group(columns: ["equipment", "timeSlot"])
  |> count()
```

### 5-4. 예측 신뢰도 게이지

```
Recharts: RadialBarChart
- startAngle=180, endAngle=0 (반원)
- background: fill="#f1f5f9"
- RadialBar: 동적 fill (신뢰도 기반 색상)
- 중앙 텍스트: absolute positioning으로 퍼센트 표시
```

---

## 6. 품질 분석 차트

### 6-1. pH/염도/식감 트렌드 라인 차트

```
Recharts: LineChart (이중 Y축)
- Left Y: pH (3.5-6.5), 염도% (0-3.5)
- Right Y: 식감점수 (0-100)
- 기준선: ReferenceArea (정상범위 밴드)
- 이상 포인트: activeDot 색상 빨강 처리
```

### 6-2. 로트별 품질 분포 박스플롯

```
구현: Recharts 기본 제공 없음 → ComposedChart 커스텀
- ErrorBar 컴포넌트로 수염(whisker) 구현
- CustomBar로 박스(Q1-Q3) 구현
- 이상치: scatter 포인트
- 기준선: ReferenceLine (규격 상/하한)
```

### 6-3. 합격률 주간/월간 추이

```
Recharts: ComposedChart
- Bar: 주간 합격/불합격 건수 (stacked)
- Line: 합격률% (secondary Y축)
- ReferenceLine: target=95% (목표선)
```

---

## 7. 재고 현황 시각화

### 7-1. 재고 수준 게이지 바

```
구현: CSS Progress Bar (Recharts 불필요)
- 트랙: 0 ~ maxStock
- 채우기: current/max * 100%
- 안전재고 마커: absolute position 빨간 수직선
- 색상: current > safetyStock ? 안전 : 위험 분기
```

### 7-2. 원자재 소진 예측 차트

```
Recharts: LineChart
- Line (현재 재고 추이): 실선
- Line (예측 재고): strokeDasharray 점선
- ReferenceLine (안전재고): y=safetyStock, 빨간 수평선
- 소진 예정일 Marker: ReferenceLine x=depletionDate
```

### 7-3. 입고/출고 흐름 차트

```
Recharts: BarChart (grouped)
- Bar (입고): fill="#3b82f6", 양수
- Bar (출고): fill="#f97316", 음수 표현 (절댓값 표시)
- ZeroLine: y=0 기준선
- Tooltip: 입고/출고 절댓값 표시
```

---

## 8. Next.js 컴포넌트 구조

### 파일 구조

```
src/
├── components/
│   └── charts/
│       ├── kpi/
│       │   ├── KpiCard.tsx
│       │   ├── KpiCardGrid.tsx
│       │   └── SparklineChart.tsx
│       ├── production/
│       │   ├── ProductionLineChart.tsx
│       │   ├── ProcessBarChart.tsx
│       │   └── DefectPieChart.tsx
│       ├── anomaly/
│       │   ├── SensorLineChart.tsx
│       │   ├── AnomalyTimeline.tsx
│       │   ├── AnomalyHeatmap.tsx
│       │   └── ConfidenceGauge.tsx
│       ├── quality/
│       │   ├── QualityTrendChart.tsx
│       │   ├── LotBoxplot.tsx
│       │   └── PassRateChart.tsx
│       └── inventory/
│           ├── InventoryGauge.tsx
│           ├── DepletionForecast.tsx
│           └── InOutFlowChart.tsx
├── hooks/
│   ├── useProductionData.ts
│   ├── useInventoryData.ts
│   ├── useAnomalyData.ts
│   ├── useQualityData.ts
│   └── useWebSocket.ts
└── lib/
    └── websocket/
        ├── wsClient.ts
        └── wsTopics.ts
```

### KpiCard Props 인터페이스

```typescript
type KpiStatus = 'normal' | 'warning' | 'danger'

interface KpiCardProps {
  label: string
  value: number | string
  unit?: string
  status: KpiStatus
  subText?: string
  trend?: { direction: 'up' | 'down'; label: string; isGood: boolean }
  sparklineData?: number[]
  progressBar?: { current: number; target: number; label: string }
  refreshLabel?: string
  children?: React.ReactNode  // 재고 리스트, 알림 리스트 등 커스텀 영역
}
```

### SensorLineChart Props 인터페이스

```typescript
interface SensorDataPoint {
  timestamp: string
  value: number
  status: 'normal' | 'warning' | 'anomaly'
}

interface SensorLineChartProps {
  sensorId: string
  sensorName: string
  unit: string
  normalRange: [number, number]
  warningRange: [number, number]
  data: SensorDataPoint[]
  isLive?: boolean  // WebSocket 실시간 여부
  height?: number
}
```

### useWebSocket 훅 패턴

```typescript
// hooks/useWebSocket.ts
import { useEffect, useRef, useCallback, useState } from 'react'

type WsStatus = 'connecting' | 'connected' | 'disconnected' | 'error'

export function useWebSocket<T>(topic: string, onMessage: (data: T) => void) {
  const wsRef = useRef<WebSocket | null>(null)
  const [status, setStatus] = useState<WsStatus>('connecting')
  const onMessageRef = useRef(onMessage)
  onMessageRef.current = onMessage  // stale closure 방지

  const connect = useCallback(() => {
    const ws = new WebSocket(process.env.NEXT_PUBLIC_WS_URL!)
    ws.onopen = () => {
      setStatus('connected')
      ws.send(JSON.stringify({ action: 'subscribe', topic }))
    }
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data)
        if (msg.topic === topic) onMessageRef.current(msg.payload)
      } catch (e) { console.error('[WS] Parse error', e) }
    }
    ws.onclose = () => {
      setStatus('disconnected')
      setTimeout(connect, 3000)  // 3초 후 자동 재연결
    }
    ws.onerror = () => {
      setStatus('error')
      ws.close()
    }
    wsRef.current = ws
  }, [topic])

  useEffect(() => {
    connect()
    return () => {
      wsRef.current?.close()
    }
  }, [connect])

  return { status }
}
```

### WebSocket 토픽 정의

```typescript
// lib/websocket/wsTopics.ts
export const WS_TOPICS = {
  SENSOR_DATA: (sensorId: string) => `sensor:${sensorId}:data`,
  ANOMALY_ALERT: 'anomaly:alert',
  PRODUCTION_UPDATE: 'production:hourly',
  INVENTORY_UPDATE: 'inventory:levels',
  QUALITY_UPDATE: 'quality:inspection',
} as const
```

### useAnomalyData 훅 (REST + WebSocket 혼합)

```typescript
// hooks/useAnomalyData.ts
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useWebSocket } from './useWebSocket'
import { aiService } from '@/services/ai.service'

export function useAnomalyData() {
  const queryClient = useQueryClient()
  const [realtimeAlerts, setRealtimeAlerts] = useState<AnomalyAlert[]>([])

  // 초기 데이터: REST API
  const { data: initialAlerts, isLoading } = useQuery({
    queryKey: ['anomaly', 'active'],
    queryFn: () => aiService.getActiveAlerts(),
    staleTime: 30 * 1000,
  })

  // 실시간 업데이트: WebSocket
  const { status: wsStatus } = useWebSocket<AnomalyAlert>(
    WS_TOPICS.ANOMALY_ALERT,
    (alert) => {
      setRealtimeAlerts(prev => [alert, ...prev.slice(0, 49)])  // 최대 50건
      // Query 캐시도 무효화해 다른 컴포넌트 동기화
      queryClient.invalidateQueries({ queryKey: ['anomaly'] })
    }
  )

  const activeAlerts = realtimeAlerts.length > 0
    ? realtimeAlerts
    : (initialAlerts ?? [])

  return { activeAlerts, isLoading, wsStatus }
}
```

---

## 9. 목업 파일 목록

| 파일 | 설명 |
|------|------|
| `mockup/pages/dashboard-executive.html` | 경영진 대시보드 — KPI 4종 + 생산/품질/재고 차트 |
| `mockup/pages/ai-anomaly.html` | AI 이상감지 — 센서 라인 + 타임라인 + 히트맵 + 게이지 |
| `mockup/styles/charts.css` | 공통 디자인 토큰 및 차트 레이아웃 스타일 |
| `mockup/scripts/charts-spec.js` | Recharts 컴포넌트 스펙 및 WebSocket 패턴 참조 |
| `mockup/data/dashboard-kpi.json` | KPI 카드 목 데이터 + 색상 로직 스펙 |
| `mockup/data/production-charts.json` | 생산 차트 목 데이터 |
| `mockup/data/ai-anomaly.json` | AI 이상감지 목 데이터 |
| `mockup/data/quality-charts.json` | 품질 분석 목 데이터 |
| `mockup/data/inventory-charts.json` | 재고 현황 목 데이터 |

---

## 10. Phase 5/6 전환 체크리스트

- [ ] shadcn/ui `Card`, `Badge`, `Progress` 컴포넌트 설치
- [ ] Recharts 설치: `npm install recharts`
- [ ] TanStack Query 설치: `npm install @tanstack/react-query`
- [ ] Zustand 설치 (전역 WebSocket 상태): `npm install zustand`
- [ ] `KpiCard.tsx` 구현 (목업 HTML 기반)
- [ ] `ProductionLineChart.tsx` 구현
- [ ] `SensorLineChart.tsx` + `useWebSocket.ts` 구현
- [ ] `AnomalyHeatmap.tsx` 구현 (커스텀 SVG)
- [ ] `ConfidenceGauge.tsx` 구현 (RadialBarChart)
- [ ] `InventoryGauge.tsx` 구현 (CSS Progress Bar)
- [ ] 접근성 검토: aria-label, role="img" 차트 설명
