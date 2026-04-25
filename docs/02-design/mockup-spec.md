# KImchi AI MES — Mockup Specification

**Version:** 1.0.0  
**Date:** 2026-04-24  
**Author:** Frontend Architect Agent  
**Phase:** Phase 3 — Mockup Development  

---

## 1. 목적

이 문서는 꽃순이김치 AI MES의 Phase 3 HTML 목업에 대한 설계 명세를 정의한다. 각 화면의 UI 구조, 핵심 인터랙션 포인트, 데이터 표시 우선순위, 모바일 대응 방식을 기술한다.

---

## 2. 디자인 시스템 요약

### 2.1 컬러 팔레트

| 용도 | 토큰 | 값 | 의미 |
|------|------|-----|------|
| Primary | `--color-primary` | `#16a34a` | 정상, 합격, 생산 진행 (김치 초록) |
| Accent | `--color-accent` | `#dc2626` | 이상, 불합격, 위험 (김치 빨강) |
| Warning | `--color-warning` | `#d97706` | 주의, 안전재고 근접, 경계값 |
| Info | `--color-info` | `#2563eb` | 중립 정보, 진행중 |
| Background | `--color-bg` | `#f8fafc` | 페이지 배경 |

### 2.2 레이아웃

- **Sidebar 고정폭:** 240px (모바일에서 Drawer로 전환)
- **Header 높이:** 60px (sticky)
- **그리드 시스템:** CSS Grid Bento 방식 (4col / 3col / 2col)
- **카드 내부 패딩:** 20px × 24px

### 2.3 반응형 브레이크포인트

| 브레이크포인트 | 레이아웃 변화 |
|---------------|-------------|
| ≥ 1280px | 4-col Bento, Sidebar 상시 표시 |
| 1024px | 2-col 그리드로 축소 |
| 768px | 1-col, Sidebar → Drawer 전환, 햄버거 메뉴 표시 |

---

## 3. 화면별 명세

### 3.1 메인 대시보드 (`pages/index.html`)

#### 목적
공장 운영자가 하루를 시작할 때 한 눈에 공장 상태를 파악하는 허브 화면.

#### UI 요소 목록
| 영역 | 컴포넌트 | 데이터 |
|------|---------|-------|
| KPI Row | 4개 KPI Card | 오늘생산량/불량률/재고부족/AI이상감지건수 |
| 생산 타임라인 | Timeline 컴포넌트 | 공정 진행상태 (done/running/pending) |
| 공정별 진행률 | Progress Bar 목록 | 공정별 % + 상태 뱃지 |
| AI 알림 패널 | Dark Card + Alert Row | 이상감지 목록 + 확신도 |
| 주간 트렌드 | Bar Chart (시각적) | 계획 vs 실적 일별 비교 |
| 이번주 요약 | Stats Card | 누적생산/평균불량률/AI건수/출하량 |

#### 인터랙션 포인트
- AI 알림 "처리" 버튼 → ai-monitor.html로 이동
- "전체 보기" 버튼 → 해당 상세 화면 이동
- 실시간 시계 (1초 갱신)
- AI 알림 배지 Pulse 애니메이션 (5초 주기)

#### 데이터 표시 우선순위
1. 미처리 AI 이상감지 (빨강 강조)
2. 오늘 생산량 달성률
3. 공정 진행 현황
4. 재고 부족 경고

#### 모바일 대응
- KPI 4-col → 1-col Stack
- AI 패널이 타임라인/진행률보다 위로 이동
- 주간 차트 숨김 (링크로 대체)
- Sidebar → Drawer (햄버거 버튼)

---

### 3.2 원부자재 입고검사 (`pages/incoming.html`)

#### 목적
입고된 원부자재의 검사 결과를 등록하고, 입고 이력을 관리하는 화면.

#### UI 요소 목록
| 영역 | 컴포넌트 | 데이터 |
|------|---------|-------|
| Step Indicator | 4단계 진행 표시 | 입고등록 → 검사입력 → 결과판정 → 입고확정 |
| 입고 기본정보 폼 | Form Grid | 입고일자/번호/품목/수량/납품업체/차량번호 |
| 검사항목 입력 | Table Form | 항목별 기준값 / 측정값 / 합격여부 |
| 종합 판정 | Radio Group | 합격 / 조건부합격 / 불합격 |
| 검사 소견 | Textarea | 자유 텍스트 |
| 입고 이력 | Data Table + Pagination | 최근 입고 목록 47건 |

#### 인터랙션 포인트
- 품목 선택 시 해당 품목 검사항목 자동 로딩 (실제 구현 시 API 호출)
- 측정값 입력 시 즉시 합격/불합격 자동 판정
- 합격/조건부/불합격 Radio 선택 시 색상 즉시 변경
- "검사 완료 · 입고 확정" → Toast + 재고 자동 반영
- 이력 테이블 행 클릭 → 상세 보기 패널 (추후 구현)

#### 데이터 표시 우선순위
1. 현재 검사중인 입고 건 (Step 진행 상태)
2. 각 검사항목의 합격/불합격 판정
3. 종합 판정 결과
4. 이력 (최신순)

#### 모바일 대응
- 좌우 2-col 레이아웃 → 세로 단일 컬럼
- 이력 테이블 → 카드형 목록으로 대체
- Step Indicator 텍스트 축약

---

### 3.3 재고 현황 (`pages/inventory.html`)

#### 목적
원재료/부재료/포장재/완제품 재고를 카테고리별로 파악하고, 안전재고 이하 품목에 대해 즉시 조치하는 화면.

#### UI 요소 목록
| 영역 | 컴포넌트 | 데이터 |
|------|---------|-------|
| 경고 배너 | Alert Banner | 안전재고 이하 품목명 + 발주 요청 버튼 |
| KPI Row | 4개 KPI Card | 원재료품목수/안전재고이하/오늘출고/오늘입고 |
| 탭 바 | Tab | 원재료/부재료/포장재/완제품 |
| 재고 카드 그리드 | Inventory Card (4-col) | 품목별 현재고/안전재고/진행바/상태 |
| 입출고 이력 | Data Table | 유형(입고/출고/조정)/품목/수량/변경후재고 |

#### 인터랙션 포인트
- 탭 전환 시 해당 카테고리 카드 표시
- 위험(빨강) 카드 "즉시 발주" → Toast + 발주 프로세스
- 주의(노랑) 카드 "발주 요청" → Toast
- 경고 배너 "발주 요청 생성" 버튼
- 이력 테이블 유형 필터 (전체/입고/출고/조정)

#### 데이터 표시 우선순위
1. 안전재고 이하 품목 경고 (배너 + 카드 강조)
2. 각 품목 현재 재고량 및 안전재고 대비 비율
3. 오늘의 입출고 요약
4. 최근 이력

#### 모바일 대응
- 경고 배너 → 전체폭
- 카드 그리드 4-col → 1-col
- 이력 테이블 → 핵심 컬럼만 표시 (품목/수량/유형)

---

### 3.4 생산 실적 입력 (`pages/production.html`)

#### 목적
오늘의 생산계획 대비 실적을 공정별로 입력하고, 불량 및 비가동 사유를 기록하는 화면.

#### UI 요소 목록
| 영역 | 컴포넌트 | 데이터 |
|------|---------|-------|
| KPI Row | 4개 KPI Card | 오늘계획량/현재실적/불량발생/가동률 |
| 계획vs실적 비교 | 그리드 Row + Progress | 제품별 계획kg/실적kg/달성률/진행바 |
| 공정별 실적 입력 | Accordion Form | 공정별 투입량/완료량/손실량/특이사항 |
| 불량 발생 기록 | Table | 공정/불량유형/수량/조치(폐기/재작업) |
| 비가동 기록 | List | 시간대/원인/분 |

#### 인터랙션 포인트
- 완료량 입력 시 손실량 자동 계산 (투입량 - 완료량)
- 달성률 실시간 재계산
- 불량/비가동 추가 등록 버튼 → 인라인 폼 추가
- "임시 저장" (5분 자동저장 + 수동)
- "실적 저장" → Toast + 재고 차감 처리

#### 데이터 표시 우선순위
1. 전체 달성률 (오늘 진행상황 요약)
2. 지연 공정 (주의색 강조)
3. 불량 발생 현황
4. 비가동 사유

#### 모바일 대응
- KPI 4-col → 2-col × 2행
- 계획vs실적 비교 → 제품명 + 달성률만 표시
- 공정 입력 폼 Accordion 각 항목 1-col

---

### 3.5 AI 이상감지 모니터링 (`pages/ai-monitor.html`)

#### 목적
공장 전체 센서 데이터를 실시간 모니터링하고, AI가 감지한 이상 신호에 대해 빠르게 대응하는 화면.

#### UI 요소 목록
| 영역 | 컴포넌트 | 데이터 |
|------|---------|-------|
| KPI Row | 4개 KPI Card | 미처리이상/오늘감지/AI정확도/센서수 |
| 센서 현황 그리드 | Sensor Card (3-col) | 센서명/현재값/허용범위/Sparkline 그래프 |
| 이상감지 목록 | Alert List | 심각도/제목/메타/확신도/상태/처리버튼 |
| 상세 분석 패널 | Detail Panel | 감지모델/확신도/이탈지속시간/AI추천조치 |
| AI 모델 상태 | Stats Panel | 버전/마지막학습/정확도/오늘처리건수 |

#### 인터랙션 포인트
- 센서 카드 값 2초 간격 실시간 갱신 (JS 시뮬레이션)
- 이상 센서 빨간색 강조 + 애니메이션
- 알림 목록 항목 클릭 → 상세 분석 패널 업데이트
- "점검 요청 발송" → Toast + 담당자 알림 처리
- "오탐으로 분류" → AI 학습 피드백
- "모델 재학습 예약" → 관리자 알림

#### 데이터 표시 우선순위
1. 미처리 Critical 이상 (빨간 강조)
2. Warning 상태 모니터링 중 항목
3. 전체 센서 상태 개요
4. AI 모델 신뢰도 지표

#### 모바일 대응
- 센서 그리드 3-col → 1-col
- 상세 분석 패널 → 목록 항목 탭으로 전환
- 실시간 갱신 주기 조정 (배터리 절약)

---

### 3.6 품질검사 결과 (`pages/quality.html`)

#### 목적
생산 완료 로트에 대해 이화학/관능/미생물 검사 결과를 입력하고, 합격 기준 대비 현황을 시각화하며 로트별 품질 이력을 관리하는 화면.

#### UI 요소 목록
| 영역 | 컴포넌트 | 데이터 |
|------|---------|-------|
| 로트 선택 바 | Form Row | 로트번호/검사일시/검사원 선택 |
| Gauge 섹션 | Quality Gauge (3-col) | pH/염도/관능점수 — 진행바 + 허용범위 마커 |
| 전체 검사항목 | Measurement List + Form | 이화학(pH/염도/수분/산도) + 관능(4항목) + 미생물 |
| 종합 판정 | Radio Group | 합격/조건부합격/불합격 |
| 로트별 이력 | Data Table | 최근 7개 로트 비교 |
| 트렌드 요약 | Summary Bar | pH/염도/관능 평균 + 합격률 |

#### 인터랙션 포인트
- 측정값 입력 즉시 → Gauge 바 실시간 업데이트
- 허용범위 초과 시 값 빨간색 + Gauge 색상 변경
- 관능 4항목 합산 자동 계산
- 로트 선택 변경 → 이력 테이블 필터링
- "검사 완료 확정" → Toast + 출하 가능 여부 업데이트

#### 데이터 표시 우선순위
1. 현재 측정값과 허용범위 대비 상태 (Gauge)
2. 허용범위 초과/근접 항목 강조
3. 종합 판정 결과
4. 로트별 트렌드

#### 모바일 대응
- Gauge 3-col → 1-col Stack
- 이력 테이블 → 핵심 컬럼(로트/pH/염도/결과)만 표시
- 검사항목 입력 폼 2-col → 1-col

---

## 4. 컴포넌트 → Next.js 전환 매핑

| 목업 요소 | Next.js 컴포넌트 경로 | Props 개요 |
|---------|---------------------|-----------|
| KPI Card | `components/ui/KpiCard.tsx` | `label, value, unit, trend, color` |
| Timeline | `components/ui/Timeline.tsx` | `items: TimelineItem[]` |
| Inventory Card | `components/ui/InventoryCard.tsx` | `item, current, safety, status` |
| Sensor Card | `components/ai/SensorCard.tsx` | `sensor, value, range, status` |
| Quality Gauge | `components/quality/QualityGauge.tsx` | `name, value, min, max, unit` |
| Alert Item | `components/ai/AnomalyAlertItem.tsx` | `severity, title, confidence, time` |
| Radio Pass/Fail | `components/ui/JudgmentRadio.tsx` | `value, onChange` |
| Data Table | `components/ui/DataTable.tsx` | `columns, data, pagination` |
| Progress Bar | `components/ui/ProgressBar.tsx` | `value, max, color, height` |
| Badge | `components/ui/Badge.tsx` | `variant: pass|fail|cond|info|neutral` |

---

## 5. Mock 데이터 → API 스키마 매핑

| JSON 파일 | 대응 API 엔드포인트 | 비고 |
|----------|-------------------|------|
| `data/dashboard.json` | `GET /api/v1/production/dashboard` | KPI + 타임라인 + 트렌드 |
| `data/quality.json` | `GET /api/v1/quality/lots/:lotId` | 로트별 검사결과 |
| (인라인) incoming 이력 | `GET /api/v1/incoming/history` | 페이지네이션 포함 |
| (인라인) inventory cards | `GET /api/v1/inventory/summary` | 카테고리별 재고 |
| (인라인) AI alerts | `GET /api/v1/ai/alerts` | 실시간 → WebSocket 전환 예정 |
| (인라인) sensor values | `GET /api/v1/ai/sensors/realtime` | InfluxDB 연동 |

---

## 6. 접근성 (WCAG 2.1 AA) 고려사항

- 모든 form input에 `<label>` 명시적 연결
- 색상만으로 상태 구분 금지 → 텍스트 뱃지 병행 사용
- 버튼 클릭 영역 최소 44×44px
- 포커스 링 유지 (outline 제거 금지)
- 실시간 갱신 알림은 `aria-live="polite"` 처리 예정
- 한국어 UI → `lang="ko"` 선언 완료

---

## 7. 다음 단계 (Phase 4 → 6)

1. **Phase 4 — API 설계:** 위 Mock 데이터 구조를 OpenAPI 3.0 스펙으로 정의
2. **Phase 5 — 디자인 시스템:** shadcn/ui 기반으로 `mockup/styles/main.css`의 CSS 변수를 `tailwind.config.js`로 이관
3. **Phase 6 — UI 구현:** 각 컴포넌트 매핑표를 기반으로 Next.js App Router 구현. TanStack Query로 API 연동
