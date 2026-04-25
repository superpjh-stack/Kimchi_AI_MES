# scripts — Design Document

> **Summary**: DB 마이그레이션, 리셋, 개발 시드, 연결 확인, LOT 채번 유틸리티 구현 상세 설계
>
> **Feature**: scripts
> **Version**: 1.0
> **Date**: 2026-04-25
> **Status**: Draft
> **References**: `docs/01-plan/features/scripts.plan.md`, `docs/02-design/features/db-schema.design.md`

---

## 1. 구현 파일 구조

```
backend/
  src/
    db/
      migrate.ts          ← 기존 (개선 — 컬러 로그, 경로 수정)
      reset.ts            ← 신규
      seed-dev.ts         ← 신규
      check.ts            ← 신규
    lib/
      lot.ts              ← 신규

database/
  migrations/
    V1__init_schema.sql       ← 기존
    V2__seed_master_data.sql  ← 기존
    V3__seed_dev_data.sql     ← 신규

backend/package.json          ← 스크립트 추가
package.json (루트)           ← setup 스크립트 추가
```

---

## 2. 각 파일 상세 설계

---

### 2.1 `backend/src/db/migrate.ts` (개선)

**현재 상태**: 동작하지만 컬러 없음, 경로 `__dirname` 의존  
**개선 사항**: `import.meta.url` 기반 경로 계산, `ANSI` 컬러 출력

```typescript
// 의존성: pg (기존), node 내장 fs/path/url

interface MigrationFile {
  version: string;   // e.g. "V1__init_schema.sql"
  path: string;      // 절대 경로
}

// 실행 흐름
async function migrate(): Promise<void>
  1. Client 연결 (DATABASE_URL 우선, 없으면 개별 환경변수)
  2. schema_migrations 테이블 CREATE IF NOT EXISTS
  3. migrations 배열 순회 (V1 → V2 순서 고정)
     - 이미 적용: [SKIP] 출력 (yellow)
     - 파일 없음: [WARN] 출력, continue
     - 적용 대상: BEGIN → SQL 실행 → INSERT version → COMMIT
       성공: [OK] (green)
       실패: ROLLBACK → [FAIL] (red) → throw
  4. "Migration complete" 출력 후 client.end()

// 에러 처리
  - production에서 실행 제한 없음 (migrate는 어느 환경에서도 실행 가능)
  - 실패 시 해당 버전 ROLLBACK, 이후 버전 중단
```

---

### 2.2 `backend/src/db/reset.ts` (신규)

**목적**: 개발 환경 DB 전체 초기화 후 재구성  
**안전장치**: `NODE_ENV=production` 시 즉시 종료

```typescript
// 실행 흐름
async function reset(): Promise<void>
  1. NODE_ENV 확인 → production이면 에러 출력 후 process.exit(1)
  2. 확인 메시지 출력: "⚠️  DEV ONLY: 모든 테이블을 삭제하고 재생성합니다."
  3. DB 연결
  4. CASCADE DROP
     → DROP SCHEMA public CASCADE
     → CREATE SCHEMA public
     → GRANT ALL ON SCHEMA public TO {POSTGRES_USER}
  5. migrate() 함수 임포트 후 호출 (V1 → V2 순서 적용)
  6. "Reset complete" 출력

// 컬러 출력
  red: 경고 메시지
  green: 완료 메시지
  yellow: 진행 상태
```

---

### 2.3 `backend/src/db/seed-dev.ts` (신규)

**목적**: 개발용 더미 트랜잭션 데이터 삽입  
**안전장치**: `NODE_ENV=production` 시 즉시 종료  
**멱등성**: 실행 전 기존 dev seed 데이터 삭제 후 재삽입

```typescript
// 실행 흐름
async function seedDev(): Promise<void>
  1. NODE_ENV 확인 → production이면 종료
  2. V3__seed_dev_data.sql 읽어서 실행
     (database/migrations/V3__seed_dev_data.sql)
  3. 성공 시 삽입된 데이터 수 출력

// 대안: SQL 파일 없이 TypeScript로 직접 작성
  - 의존성 최소화, 타입 안정성 확보
  - V2 시드의 item_code, partner_id 참조 필요
```

---

### 2.4 `backend/src/db/check.ts` (신규)

**목적**: PostgreSQL/Redis 연결 상태 즉시 확인

```typescript
// 실행 흐름
async function check(): Promise<void>
  1. PostgreSQL 연결 시도
     - 성공: [PostgreSQL] ✓ connected  (host, db, latency ms 출력)
     - 실패: [PostgreSQL] ✗ {error.message}
  2. Redis 연결 시도 (ioredis ping)
     - 성공: [Redis] ✓ connected  (host, port, latency ms 출력)
     - 실패: [Redis] ✗ {error.message}
  3. 결과 요약 출력
     - 모두 성공: "All services connected"
     - 일부 실패: "Some services failed" + exit(1)

// latency 측정: Date.now() 기준
// ioredis 인스턴스: 기존 config/redis.ts 재사용 또는 별도 인스턴스
```

---

### 2.5 `backend/src/lib/lot.ts` (신규)

**목적**: LOT 번호 채번 로직 단일화

```typescript
// LOT 형식: KK-YYYYMMDD-{ITEM_CODE}-{NNN}
// 예시: KK-20260424-CABBAGE-001

interface LotOptions {
  itemCode: string;   // 품목 코드 (대문자 변환)
  date?: Date;        // 기본값: new Date()
}

// 메인 함수
export async function generateLotNumber(
  client: PoolClient,
  opts: LotOptions
): Promise<string>

  1. date → "YYYYMMDD" 문자열 변환
  2. 당일 해당 품목 LOT 카운트 조회
     SELECT COUNT(*) FROM receiving
     WHERE item_code = $1
       AND DATE(created_at AT TIME ZONE 'Asia/Seoul') = $2
     → count + 1 = 순번
  3. 순번 zero-padding: String(seq).padStart(3, '0')
  4. 반환: `KK-${yyyymmdd}-${itemCode.toUpperCase()}-${pad}`

// 순수 포맷 함수 (DB 조회 없이 순번 지정)
export function formatLotNumber(
  itemCode: string,
  date: Date,
  seq: number
): string

// 날짜 유틸
export function toYYYYMMDD(date: Date): string
  → Asia/Seoul 기준 (Intl.DateTimeFormat 사용)
```

---

## 3. V3 시드 데이터 설계

**파일**: `database/migrations/V3__seed_dev_data.sql`  
**실행 조건**: 개발 환경 전용 (seed-dev.ts에서만 호출)

### 3.1 삽입 데이터 상세

#### 입고 (receiving + receiving_items) — 10건
```sql
-- 합격 7건, 불합격 2건, 조건부합격 1건
-- V2 partners(구매처), items(원자재) 참조
-- LOT 번호: KK-20260420-CABBAGE-001 ~ KK-20260425-SALT-003 형태
-- received_at: 2026-04-20 ~ 2026-04-24 (과거 데이터)
```

#### 재고 (inventory) — 20 LOT
```sql
-- receiving 합격 건과 연계
-- status: AVAILABLE 15건, RESERVED 3건, EXHAUSTED 2건
-- expiry_date: 30일 ~ 180일 범위 분산 (유통기한 임박 테스트용 포함)
-- 수량: 50~500kg 랜덤
```

#### 생산계획 + 실적 (production_plan + production_result) — 8건
```sql
-- 상태: completed 5건, in_progress 2건, planned 1건
-- 품목: 포기김치 2kg (FP-KIMCHI-001), 깍두기 1kg (FP-KKAKDUGI-001)
-- 날짜: 2026-04-21 ~ 2026-04-25
```

#### 품질검사 (inspection) — 12건
```sql
-- inspection_type: incoming 8건, process 4건
-- result: pass 9건, fail 2건, conditional_pass 1건
-- 검사 항목: salinity, ph, moisture, appearance (JSON 배열)
```

#### 출하 (shipment + shipment_items) — 5건
```sql
-- 상태: shipped 3건, pending 2건
-- V2 partners(납품처) 참조
-- shipped_at: 2026-04-22 ~ 2026-04-24
```

### 3.2 실행 순서 (FK 의존성)

```
partners, items (V2 기존)
    ↓
receiving, receiving_items
    ↓
inventory (receiving_items 참조)
    ↓
production_plan
    ↓
production_result (production_plan 참조)
    ↓
inspection (receiving_items 또는 production_result 참조)
    ↓
shipment, shipment_items (inventory 참조)
```

---

## 4. package.json 스크립트 설계

### 4.1 `backend/package.json`

```json
{
  "scripts": {
    "dev":          "tsx watch --env-file ../.env src/server.ts",
    "build":        "tsc",
    "start":        "node dist/server.js",
    "migrate":      "tsx --env-file ../.env src/db/migrate.ts",
    "db:reset":     "tsx --env-file ../.env src/db/reset.ts",
    "db:seed:dev":  "tsx --env-file ../.env src/db/seed-dev.ts",
    "db:check":     "tsx --env-file ../.env src/db/check.ts"
  }
}
```

### 4.2 루트 `package.json`

```json
{
  "scripts": {
    "dev":    "concurrently \"pnpm --filter backend dev\" \"pnpm --filter frontend dev\"",
    "build":  "pnpm --filter backend build && pnpm --filter frontend build",
    "migrate":"pnpm --filter backend migrate",
    "setup":  "pnpm install && pnpm --filter backend migrate && pnpm --filter backend db:seed:dev",
    "db:reset":"pnpm --filter backend db:reset",
    "db:check":"pnpm --filter backend db:check"
  }
}
```

---

## 5. 컬러 출력 유틸

별도 라이브러리(chalk 등) 없이 ANSI 코드 직접 사용:

```typescript
// backend/src/db/_colors.ts (내부 유틸, export 없이 공유)
const c = {
  green:  (s: string) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  red:    (s: string) => `\x1b[31m${s}\x1b[0m`,
  cyan:   (s: string) => `\x1b[36m${s}\x1b[0m`,
  bold:   (s: string) => `\x1b[1m${s}\x1b[0m`,
} as const;
```

---

## 6. 구현 순서 (Do Phase)

| 순서 | 파일 | 의존성 |
|------|------|--------|
| 1 | `backend/src/db/_colors.ts` | 없음 |
| 2 | `backend/src/lib/lot.ts` | pg |
| 3 | `backend/src/db/migrate.ts` (개선) | _colors |
| 4 | `backend/src/db/check.ts` | _colors, config/redis |
| 5 | `backend/src/db/reset.ts` | _colors, migrate |
| 6 | `database/migrations/V3__seed_dev_data.sql` | V1, V2 데이터 |
| 7 | `backend/src/db/seed-dev.ts` | _colors, V3 SQL |
| 8 | `backend/package.json` (스크립트 추가) | — |
| 9 | `package.json` 루트 (스크립트 추가) | — |

---

## 7. 검증 기준

| 항목 | 검증 방법 |
|------|---------|
| `pnpm migrate` | 이미 적용 버전 SKIP, 신규만 적용 확인 |
| `pnpm db:reset` | 빈 상태에서 전체 테이블 재생성 후 `\dt` 확인 |
| `pnpm db:seed:dev` | 각 테이블 COUNT 확인 (receiving ≥10, inventory ≥20 등) |
| `pnpm db:check` | PostgreSQL/Redis 모두 ✓ 출력 |
| LOT 채번 | 동일 날짜/품목 중복 없이 001→002→003 순서 증가 |
| production 안전장치 | `NODE_ENV=production pnpm db:reset` → 에러 종료 확인 |

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-04-25 | Initial design |
