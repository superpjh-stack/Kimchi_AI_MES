# production — Plan Document

> **Feature**: production (공정관리)
> **Version**: 1.0
> **Date**: 2026-04-26
> **Status**: Active

## 1. 목적

공장 내 생산 공정 전반(생산 지시 → 실적 기록 → 품질 검사 → HACCP 관리)을 화면으로 구현하여
작업자 및 관리자가 실시간으로 공정 현황을 파악하고 실적을 입력할 수 있도록 한다.

## 2. 범위

| 페이지 | 경로 | 역할 |
|--------|------|------|
| 생산 현황 | `/production` | 생산 계획 목록 + KPI |
| 생산 지시 | `/production/order` | 계획 생성 / 상태 변경 |
| 생산 실적 | `/production/result` | 실적 등록 / 실적 목록 |
| 공정 흐름 | `/production/process` | 공정 단계별 현황 시각화 |
| 품질 검사 | `/quality` | 검사 목록 / 검사 등록 |
| HACCP 관리 | `/quality/haccp` | CCP 합격률 / HACCP 요약 |

## 3. 사용 API (백엔드 기존 구현)

### 생산
- `GET /api/v1/production/plans` — 계획 목록 (status, dateFrom, dateTo 필터)
- `POST /api/v1/production/plans` — 계획 생성 (MANAGER 이상)
- `GET /api/v1/production/plans/:id` — 계획 상세
- `PATCH /api/v1/production/plans/:id/status` — 상태 변경
- `POST /api/v1/production/plans/:planId/results` — 실적 등록
- `GET /api/v1/production/results/:id` — 실적 상세
- `GET /api/v1/production/results/:id/traceability` — 이력 추적

### 품질
- `GET /api/v1/quality` — 검사 목록 (resultType, dateFrom, dateTo 필터)
- `POST /api/v1/quality` — 검사 등록
- `GET /api/v1/quality/haccp/summary` — HACCP 요약
- `GET /api/v1/quality/haccp/failure-rate` — CCP 실패율

## 4. 사용자 시나리오

1. **공장장(MANAGER)**: 생산 지시 탭에서 생산 계획 생성 → CONFIRMED 상태로 확정
2. **작업자(OPERATOR)**: 생산 현황에서 진행 중 계획 확인 → 실적 탭에서 실적 등록
3. **품질담당(QUALITY_MANAGER)**: 품질 검사 탭에서 LOT 검사 결과 입력
4. **전체**: HACCP 관리 탭에서 CCP 합격률 모니터링

## 5. 우선순위

| 순위 | 항목 | 이유 |
|------|------|------|
| 1 | 생산 현황 | 핵심 대시보드 |
| 2 | 품질 검사 | HACCP 의무 |
| 3 | 생산 지시/실적 | 운영 흐름 |
| 4 | 공정 흐름 | 시각화 |
| 5 | HACCP 관리 | 상세 분석 |
