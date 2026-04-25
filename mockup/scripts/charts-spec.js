/**
 * 꽃순이김치 AI MES — 차트 컴포넌트 스펙 및 WebSocket 패턴
 *
 * 이 파일은 Next.js 컴포넌트 전환을 위한 설계 참조 문서입니다.
 * 실제 구현 시 각 섹션을 별도 .tsx 파일로 분리합니다.
 *
 * 컴포넌트 파일 구조:
 * src/
 * ├── components/
 * │   └── charts/
 * │       ├── kpi/
 * │       │   ├── KpiCard.tsx              — 단일 KPI 카드
 * │       │   ├── KpiCardGrid.tsx          — 4개 KPI 카드 그리드
 * │       │   └── SparklineChart.tsx       — 인라인 스파크라인
 * │       ├── production/
 * │       │   ├── ProductionLineChart.tsx  — 시간대별 생산량 라인
 * │       │   ├── ProcessBarChart.tsx      — 공정별 가동률 바
 * │       │   └── DefectPieChart.tsx       — 불량 유형 파이
 * │       ├── anomaly/
 * │       │   ├── SensorLineChart.tsx      — 센서 실시간 라인 (밴드 포함)
 * │       │   ├── AnomalyTimeline.tsx      — 이상 발생 타임라인
 * │       │   ├── AnomalyHeatmap.tsx       — 시간대 x 설비 히트맵
 * │       │   └── ConfidenceGauge.tsx      — AI 신뢰도 게이지
 * │       ├── quality/
 * │       │   ├── QualityTrendChart.tsx    — pH/염도/식감 트렌드
 * │       │   ├── LotBoxplot.tsx           — 로트별 품질 박스플롯
 * │       │   └── PassRateChart.tsx        — 합격률 추이
 * │       └── inventory/
 * │           ├── InventoryGauge.tsx       — 재고 수준 게이지 바
 * │           ├── DepletionForecast.tsx    — 소진 예측 라인
 * │           └── InOutFlowChart.tsx       — 입고/출고 흐름 바
 * ├── hooks/
 * │   ├── useProductionData.ts   — 생산 데이터 (TanStack Query + WebSocket)
 * │   ├── useInventoryData.ts    — 재고 데이터 (TanStack Query)
 * │   ├── useAnomalyData.ts      — AI 이상감지 (WebSocket 실시간)
 * │   ├── useQualityData.ts      — 품질 데이터 (TanStack Query)
 * │   └── useWebSocket.ts        — WebSocket 연결 관리
 * └── lib/
 *     └── websocket/
 *         ├── wsClient.ts        — WebSocket 싱글톤 클라이언트
 *         └── wsTopics.ts        — 토픽 상수 정의
 */

// ============================================================
// 1. Recharts 컴포넌트 스펙 — 시간대별 생산량 라인 차트
// ============================================================
const productionLineChartSpec = {
  component: 'ComposedChart',
  recharts_imports: ['ComposedChart', 'Line', 'Area', 'XAxis', 'YAxis', 'CartesianGrid', 'Tooltip', 'Legend', 'ReferenceLine', 'ResponsiveContainer'],
  props: {
    // 목표선: strokeDasharray="5 5", stroke="#94a3b8"
    // 실적선: stroke="#3b82f6", strokeWidth=2.5
    // 실적 면적: fill="#3b82f6", fillOpacity=0.08
    // ReferenceLine: 현재 시간 세로선
    targetLine: { type: 'Line', stroke: '#94a3b8', strokeDasharray: '5 5', dot: false },
    actualLine: { type: 'Area', stroke: '#3b82f6', strokeWidth: 2.5, fill: '#3b82f6', fillOpacity: 0.08 },
    referenceLine: { x: 'currentHour', stroke: '#ef4444', strokeDasharray: '3 3', label: '현재' }
  },
  dataKey: {
    x: 'hour',           // "06:00", "07:00" ...
    target: 'cumTarget', // 누적 목표
    actual: 'cumActual'  // 누적 실적 (미래는 null → 차트에서 자동 절단)
  }
};

// ============================================================
// 2. Recharts — 공정별 가동률 수평 바 차트
// ============================================================
const processBarChartSpec = {
  component: 'BarChart',
  recharts_imports: ['BarChart', 'Bar', 'XAxis', 'YAxis', 'CartesianGrid', 'Tooltip', 'Cell', 'ReferenceLine', 'ResponsiveContainer'],
  props: {
    layout: 'vertical',      // 수평 바
    barSize: 20,
    referenceLineX: 85,      // 목표 가동률
    colorLogic: 'v >= 85 ? "#3b82f6" : v >= 60 ? "#f59e0b" : "#ef4444"'
  },
  dataKey: { y: 'process', x: 'utilization' }
};

// ============================================================
// 3. Recharts — 불량 유형 파이 (도넛)
// ============================================================
const defectPieChartSpec = {
  component: 'PieChart',
  recharts_imports: ['PieChart', 'Pie', 'Cell', 'Tooltip', 'Legend', 'ResponsiveContainer'],
  props: {
    innerRadius: '55%',    // 도넛 스타일
    outerRadius: '80%',
    paddingAngle: 3,
    labelLine: false,
    customLabel: 'percentage >= 10 ? `${name} ${percentage}%` : null'
  }
};

// ============================================================
// 4. Recharts — 센서 실시간 라인 차트 (정상범위 밴드)
// ============================================================
const sensorLineChartSpec = {
  component: 'ComposedChart',
  recharts_imports: ['ComposedChart', 'Line', 'Area', 'XAxis', 'YAxis', 'CartesianGrid', 'Tooltip', 'ReferenceArea', 'ResponsiveContainer'],
  props: {
    // ReferenceArea로 정상범위 밴드 구현
    normalBand: { type: 'ReferenceArea', y1: 2, y2: 7, fill: '#22c55e', fillOpacity: 0.08 },
    warningBand: { type: 'ReferenceArea', y1: 7, y2: 9, fill: '#f59e0b', fillOpacity: 0.06 },
    // 실제 데이터 라인
    sensorLine: {
      type: 'Line',
      stroke: '#3b82f6',
      strokeWidth: 2.5,
      // dot 색상을 상태에 따라 동적으로 — CustomDot 컴포넌트 사용
      dot: '<CustomDot status={point.status} />'
    }
  },
  // 실시간 업데이트: WebSocket 이벤트 수신 시 데이터 배열에 push + 오래된 데이터 shift
  realtimeUpdate: 'setData(prev => [...prev.slice(-60), newPoint])  // 최근 60개 포인트 유지'
};

// ============================================================
// 5. Recharts — AI 신뢰도 게이지 (RadialBarChart)
// ============================================================
const confidenceGaugeSpec = {
  component: 'RadialBarChart',
  recharts_imports: ['RadialBarChart', 'RadialBar', 'PolarAngleAxis', 'ResponsiveContainer'],
  props: {
    startAngle: 180,
    endAngle: 0,
    innerRadius: '60%',
    outerRadius: '100%',
    // 단일 값 표시: background + filled
    background: { fill: '#f1f5f9' },
    fill: 'confidence >= 0.9 ? "#ef4444" : confidence >= 0.7 ? "#f59e0b" : "#22c55e"'
  }
};

// ============================================================
// 6. Recharts — 재고 소진 예측 차트
// ============================================================
const depletionForecastSpec = {
  component: 'LineChart',
  recharts_imports: ['LineChart', 'Line', 'XAxis', 'YAxis', 'CartesianGrid', 'Tooltip', 'ReferenceLine', 'ResponsiveContainer'],
  props: {
    // 안전재고 수평선
    safetyLine: { type: 'ReferenceLine', y: 'safetyStock', stroke: '#ef4444', strokeDasharray: '5 5', label: '안전재고' },
    // 재고 수준 라인 (빨간색으로 변하는 구간 처리)
    stockLine: { type: 'Line', stroke: 'autoColor', strokeWidth: 2.5 }
  }
};

// ============================================================
// 7. WebSocket 연결 관리 패턴
// ============================================================
const webSocketPattern = {
  /**
   * useWebSocket.ts
   *
   * import { useEffect, useRef, useCallback } from 'react'
   *
   * type WsMessage<T> = { topic: string; payload: T; timestamp: string }
   *
   * export function useWebSocket<T>(topic: string, onMessage: (data: T) => void) {
   *   const wsRef = useRef<WebSocket | null>(null)
   *
   *   const connect = useCallback(() => {
   *     const ws = new WebSocket(process.env.NEXT_PUBLIC_WS_URL!)
   *     ws.onopen = () => ws.send(JSON.stringify({ action: 'subscribe', topic }))
   *     ws.onmessage = (event) => {
   *       const msg: WsMessage<T> = JSON.parse(event.data)
   *       if (msg.topic === topic) onMessage(msg.payload)
   *     }
   *     ws.onclose = () => setTimeout(connect, 3000)  // 자동 재연결
   *     ws.onerror = () => ws.close()
   *     wsRef.current = ws
   *   }, [topic, onMessage])
   *
   *   useEffect(() => {
   *     connect()
   *     return () => wsRef.current?.close()
   *   }, [connect])
   * }
   */

  topics: {
    SENSOR_DATA: 'sensor:data',          // 5초 갱신, InfluxDB
    ANOMALY_ALERT: 'anomaly:alert',       // 이상 발생 즉시
    PRODUCTION_UPDATE: 'production:update', // 5분 갱신
    INVENTORY_UPDATE: 'inventory:update'  // 재고 변동 시
  }
};

// ============================================================
// 8. TanStack Query 훅 패턴
// ============================================================
const tanstackQueryPattern = {
  /**
   * useProductionData.ts
   *
   * export function useProductionData(date: string) {
   *   return useQuery({
   *     queryKey: ['production', 'hourly', date],
   *     queryFn: () => productionService.getHourlyData(date),
   *     refetchInterval: 5 * 60 * 1000,  // 5분 폴링 (WebSocket 백업)
   *     staleTime: 4 * 60 * 1000,
   *   })
   * }
   *
   * useInventoryData.ts
   *
   * export function useInventoryData() {
   *   return useQuery({
   *     queryKey: ['inventory', 'levels'],
   *     queryFn: () => inventoryService.getLevels(),
   *     refetchInterval: 60 * 1000,  // 1분 폴링
   *   })
   * }
   *
   * useAnomalyData.ts (WebSocket + Query 혼합)
   *
   * export function useAnomalyData() {
   *   const queryClient = useQueryClient()
   *   const [activeAlerts, setActiveAlerts] = useState<AnomalyAlert[]>([])
   *
   *   // 초기 데이터: REST API
   *   const { data: initialAlerts } = useQuery({
   *     queryKey: ['anomaly', 'active'],
   *     queryFn: () => aiService.getActiveAlerts(),
   *   })
   *
   *   // 실시간 업데이트: WebSocket
   *   useWebSocket<AnomalyAlert>('anomaly:alert', (alert) => {
   *     setActiveAlerts(prev => [alert, ...prev])
   *     queryClient.invalidateQueries({ queryKey: ['anomaly'] })
   *   })
   *
   *   return { activeAlerts: activeAlerts ?? initialAlerts ?? [] }
   * }
   */
};

// 개발 참고용 — 브라우저에서 로드 시 스펙 출력
if (typeof window !== 'undefined') {
  console.log('[Chart Spec] 꽃순이김치 MES 차트 컴포넌트 스펙 로드됨');
  console.table({
    '생산 라인 차트': 'ComposedChart (Line + Area)',
    '가동률 바 차트': 'BarChart (horizontal, Cell coloring)',
    '불량 파이 차트': 'PieChart (Doughnut)',
    '센서 라인 차트': 'ComposedChart + ReferenceArea (밴드)',
    '신뢰도 게이지': 'RadialBarChart (반원형)',
    '재고 예측': 'LineChart + ReferenceLine',
    '입출고 흐름': 'BarChart (stacked, grouped)'
  });
}
