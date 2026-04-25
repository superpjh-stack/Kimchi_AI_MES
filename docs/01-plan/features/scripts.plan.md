# scripts — Plan Document

> **Summary**: 꽃순이김치 AI MES 개발 운영에 필요한 DB 마이그레이션, 시드 데이터, 개발 유틸리티 스크립트 체계 구축
>
> **Project**: 꽃순이김치AI_MES
> **Feature**: scripts
> **Version**: 1.0
> **Date**: 2026-04-25
> **Status**: Draft

---

## 1. Overview

### 1.1 Purpose

로컬 개발 환경 세팅, DB 초기화, 시드 데이터 로딩, 재설정 등 반복 작업을 스크립트화하여 개발 생산성을 높인다.

### 1.2 Background

- PostgreSQL 스키마(V1) 및 마스터 시드(V2) SQL 파일은 작성 완료
- `migrate.ts` 러너 존재하나 `reset`, `seed-dev`, `check-db` 등 개발 편의 스크립트 부재
- 팀 합류 시 "처음 세팅" 절차가 문서/스크립트로 정리되지 않아 진입 장벽 존재
- LOT 번호 채번 로직이 서비스 코드에 산재 → 유틸로 단일화 필요

### 1.3 Related Documents

- DB 스키마: `docs/02-design/features/db-schema.design.md`
- API 명세: `docs/02-design/features/api-spec.design.md`
- 로컬 개발 설정: `CLAUDE.md`

---

## 2. Scope

### 2.1 In Scope

- [x] DB 마이그레이션 러너 개선 (`pnpm migrate`)
- [x] DB 리셋 스크립트 (`pnpm db:reset`) — 개발 전용
- [x] 개발용 추가 시드 스크립트 (`pnpm db:seed:dev`) — 더미 트랜잭션 데이터
- [x] DB 연결 상태 확인 스크립트 (`pnpm db:check`)
- [x] LOT 번호 채번 유틸리티 (`src/lib/lot.ts`)
- [x] 루트 `pnpm setup` — 최초 세팅 원커맨드 실행

### 2.2 Out of Scope

- 프로덕션 배포 스크립트 (Phase 9 — 배포 단계)
- Docker Compose 구성
- CI/CD 파이프라인 스크립트
- Excel 데이터 임포트 도구 (별도 기능으로 관리)

---

## 3. Feature Requirements

### 3.1 Functional Requirements

| ID | 요구사항 | 우선순위 |
|----|---------|---------|
| FR-S01 | `pnpm migrate` — V1, V2 순차 적용, 이미 적용된 버전 스킵 | Must |
| FR-S02 | `pnpm db:reset` — 전체 테이블 DROP → 재생성 → 시드 적용 (dev only) | Must |
| FR-S03 | `pnpm db:seed:dev` — 입고검사/재고/생산/품질/출하 더미 데이터 삽입 | Must |
| FR-S04 | `pnpm db:check` — PostgreSQL/Redis 연결 상태 출력 | Must |
| FR-S05 | LOT 번호 채번 함수 — `KK-YYYYMMDD-{ITEM_CODE}-{NNN}` 형식 | Must |
| FR-S06 | `pnpm setup` (루트) — install → migrate → seed:dev 순서 실행 | Should |

### 3.2 Non-Functional Requirements

- `db:reset`은 `NODE_ENV=production`일 때 실행 거부
- 스크립트 실행 시 진행 상태(성공/스킵/실패) 컬러 콘솔 출력
- 멱등성: 마이그레이션은 중복 실행 시 안전하게 스킵

---

## 4. LOT 번호 채번 규칙

```
형식: KK-YYYYMMDD-{ITEM_CODE}-{NNN}
예시: KK-20260424-CABBAGE-001
      KK-20260424-CABBAGE-002
      KK-20260425-KIMCHI-001

규칙:
- KK: 꽃순이김치 고정 접두사
- YYYYMMDD: 입고/생산 일자
- ITEM_CODE: 품목 코드 (대문자)
- NNN: 당일 해당 품목 순번 (001부터, 3자리 zero-padding)

순번 채번:
  SELECT COUNT(*) FROM incoming_inspections
  WHERE item_code = $1 AND DATE(received_at) = $2
  → count + 1 로 순번 결정
```

---

## 5. 개발 시드 데이터 구성

`V3__seed_dev_data.sql` (개발 전용 — 프로덕션 미적용)

| 데이터 | 수량 | 목적 |
|--------|------|------|
| 입고검사 이력 | 20건 | 합격/불합격 혼합 |
| 재고 LOT | 30건 | FIFO 테스트용 |
| 생산계획 + 실적 | 10건 | 대시보드 차트용 |
| 품질검사 결과 | 15건 | 통계 화면 테스트용 |
| 출하 이력 | 8건 | 출하 목록 테스트용 |

---

## 6. 구현 파일 목록

```
backend/
  src/
    db/
      migrate.ts          ← 기존 (개선 대상)
      reset.ts            ← 신규
      seed-dev.ts         ← 신규
      check.ts            ← 신규
    lib/
      lot.ts              ← 신규 (LOT 채번 유틸)

database/
  migrations/
    V1__init_schema.sql   ← 기존
    V2__seed_master_data.sql ← 기존
    V3__seed_dev_data.sql ← 신규 (개발 전용)

package.json (루트)       ← setup 스크립트 추가
backend/package.json      ← db:reset, db:seed:dev, db:check 추가
```

---

## 7. pnpm 스크립트 정의

**backend/package.json 추가:**
```json
{
  "scripts": {
    "migrate":      "tsx --env-file ../.env src/db/migrate.ts",
    "db:reset":     "tsx --env-file ../.env src/db/reset.ts",
    "db:seed:dev":  "tsx --env-file ../.env src/db/seed-dev.ts",
    "db:check":     "tsx --env-file ../.env src/db/check.ts"
  }
}
```

**루트 package.json 추가:**
```json
{
  "scripts": {
    "setup": "pnpm install && pnpm --filter backend migrate && pnpm --filter backend db:seed:dev"
  }
}
```

---

## 8. Success Criteria

- [ ] `pnpm migrate` — 이미 적용된 버전 스킵, 신규 버전만 적용
- [ ] `pnpm db:reset` — 빈 DB에서 전체 재구성 완료 확인
- [ ] `pnpm db:seed:dev` — 각 모듈 화면에서 데이터 조회 가능
- [ ] `pnpm db:check` — PostgreSQL/Redis 연결 상태 정확히 출력
- [ ] LOT 채번 함수 — 동일 날짜/품목 중복 없이 순번 증가
- [ ] `NODE_ENV=production`에서 `db:reset` 실행 거부

---

## 9. Next Steps

1. `/pdca design scripts` — 스크립트 구현 상세 설계
2. `/pdca do scripts` — 구현 시작
3. 마이그레이션 실행 테스트 후 개발 서버 데이터 확인

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-04-25 | Initial draft |
