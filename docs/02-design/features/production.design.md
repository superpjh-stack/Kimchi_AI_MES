# production — Design Document

> **Feature**: production (공정관리)
> **Version**: 1.0
> **Date**: 2026-04-26
> **Status**: Draft

---

## 1. 구현 파일 구조

```
frontend/src/
  features/
    production/api.ts        ← React Query hooks (생산 API)
    quality/api.ts           ← React Query hooks (품질 API)
  app/(mes)/
    production/
      page.tsx               ← 생산 현황
      order/page.tsx         ← 생산 지시
      result/page.tsx        ← 생산 실적
      process/page.tsx       ← 공정 흐름
    quality/
      page.tsx               ← 품질 검사
      haccp/page.tsx         ← HACCP 관리
```

---

## 2. Feature API 설계

### 2.1 `features/production/api.ts`

| Hook | Method | Endpoint | 용도 |
|------|--------|----------|------|
| `useProductionPlans(params)` | GET | `/production/plans` | 계획 목록 |
| `useProductionPlan(id)` | GET | `/production/plans/:id` | 계획 상세 |
| `useCreateProductionPlan()` | POST | `/production/plans` | 계획 생성 |
| `useUpdatePlanStatus()` | PATCH | `/production/plans/:id/status` | 상태 변경 |
| `useCreateProductionResult()` | POST | `/production/plans/:id/results` | 실적 등록 |
| `useProductionResult(id)` | GET | `/production/results/:id` | 실적 상세 |
| `useTraceability(id)` | GET | `/production/results/:id/traceability` | 이력 추적 |

### 2.2 `features/quality/api.ts`

| Hook | Method | Endpoint | 용도 |
|------|--------|----------|------|
| `useQualityInspections(params)` | GET | `/quality` | 검사 목록 |
| `useQualityInspection(id)` | GET | `/quality/:id` | 검사 상세 |
| `useCreateQualityInspection()` | POST | `/quality` | 검사 등록 |
| `useHaccpSummary(params)` | GET | `/quality/haccp/summary` | HACCP 요약 |
| `useHaccpFailureRate(period)` | GET | `/quality/haccp/failure-rate` | CCP 실패율 |

---

## 3. 페이지별 UI 설계

### 3.1 `/production` — 생산 현황

**레이아웃**:
- KPI 카드 4개: 오늘 계획 건수 / 진행중 / 완료 / 평균 달성률
- 필터바: 상태(전체/DRAFT/CONFIRMED/IN_PROGRESS/COMPLETED), 날짜범위
- 테이블: 계획번호, 품목명, 계획일, 계획수량, 진행률(progress bar), 상태 badge

**Status Badge 매핑**:
- DRAFT → default "초안"
- CONFIRMED → brand "확정"
- IN_PROGRESS → warning "진행중"
- COMPLETED → success "완료"
- CANCELLED → danger "취소"

### 3.2 `/production/order` — 생산 지시

**레이아웃**:
- "생산 지시 등록" 버튼 (MANAGER 이상)
- 테이블: 계획번호, 품목, 계획수량, 계획일, 상태, 액션 버튼
- 액션: DRAFT→"확정" 버튼, CONFIRMED→"시작" 버튼
- 등록 폼(모달): 품목 선택, 계획일, 수량, 단위, 메모

### 3.3 `/production/result` — 생산 실적

**레이아웃**:
- 필터: 계획번호 검색, 날짜
- 테이블: 실적번호, 계획번호, 품목, LOT번호, 실제수량, 불량수량, 달성률, 불량률, 작업자
- "실적 등록" 버튼: 진행중 계획 선택 → 실적 입력 폼

### 3.4 `/production/process` — 공정 흐름

**레이아웃**:
- 공정 단계 카드 (가로 흐름):
  `원재료입고 → 절임/세척 → 양념배합 → 속넣기 → 발효/숙성 → 포장 → 출하`
- 각 단계: 아이콘, 단계명, 현재 진행 LOT 수, 상태 표시기
- 하단: 현재 IN_PROGRESS 생산 계획 목록

### 3.5 `/quality` — 품질 검사

**레이아웃**:
- KPI 카드: 이번주 검사 건수, 합격률, 불합격 건수, 조건부 합격
- 필터: 검사 결과, 검사 유형, 날짜
- 테이블: 검사번호, LOT번호, 품목명, 검사유형, pH, 염도, 결과, 검사자, 검사일
- "검사 등록" 버튼

### 3.6 `/quality/haccp` — HACCP 관리

**레이아웃**:
- CCP 합격률 카드 3개 (INCOMING/PROCESS/OUTGOING)
- 막대그래프: 유형별 검사 실패율 (주간/월간 토글)
- HACCP 검사 이력 테이블: 검사번호, LOT, 품목, 검사일, 검사자, 결과, CCP 상세

---

## 4. 상태/타입 매핑

### DB → Frontend 매핑

| DB 값 | 프론트 표시 |
|-------|-----------|
| DRAFT | 초안 |
| CONFIRMED | 확정 |
| IN_PROGRESS | 진행중 |
| COMPLETED | 완료 |
| CANCELLED | 취소 |
| PASS | 합격 |
| FAIL | 불합격 |
| CONDITIONAL | 조건부합격 |
| INCOMING | 입고검사 |
| PROCESS | 공정검사 |
| OUTGOING | 출하검사 |

---

## 5. 구현 순서

1. `features/production/api.ts`
2. `features/quality/api.ts`
3. `/production/page.tsx` (생산 현황)
4. `/production/order/page.tsx` (생산 지시)
5. `/production/result/page.tsx` (생산 실적)
6. `/production/process/page.tsx` (공정 흐름)
7. `/quality/page.tsx` (품질 검사)
8. `/quality/haccp/page.tsx` (HACCP 관리)
