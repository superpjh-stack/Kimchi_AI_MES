# 꽃순이김치AI_MES 핵심 데이터 모델 & API 설계 Planning Document

> **Summary**: 평창꽃순이김치 AI 특화 스마트공장 MES의 데이터 모델(ERD), REST API 엔드포인트, 실시간 데이터 요구사항, 초기 데이터 마이그레이션 계획
>
> **Project**: 꽃순이김치AI_MES
> **Version**: 0.1
> **Author**: Data Planner (PM Agent)
> **Date**: 2026-04-24
> **Status**: Draft

---

## 1. Overview

### 1.1 Purpose

평창꽃순이김치 AI 특화 스마트공장 MES의 핵심 데이터 구조를 정의한다.
PostgreSQL 16 기반의 관계형 데이터 모델, RESTful API 설계, InfluxDB/Redis 실시간 데이터 전략,
그리고 시스템 초기 구동에 필요한 마스터 데이터 시나리오를 포함한다.

### 1.2 Background

김치 제조 공정은 계절성 원재료(배추, 무, 고추), 발효 공정 특성, 위생 기준(HACCP), 납품처별 규격 차이가
복합적으로 얽혀 있다. 기존 수기 장부/엑셀 관리에서 AI MES로 전환 시 데이터 연속성과 정확성이
중요하다. 본 계획은 실무 즉시 적용 가능한 수준으로 상세하게 작성한다.

### 1.3 Related Documents

- DB: PostgreSQL 16 (주), Redis 7 (캐시), InfluxDB v2 (시계열)
- 참조: 김치 제조업 HACCP 인증 기준, 식품위생법

---

## 2. Scope

### 2.1 In Scope

- [x] 핵심 데이터 모델 ERD (텍스트 표현, 테이블 정의, FK 관계)
- [x] REST API 엔드포인트 목록 (/api/v1/ 기준, 모듈별 분류)
- [x] 실시간 데이터 요구사항 (InfluxDB 시계열, Redis 캐싱, WebSocket 이벤트)
- [x] 데이터 마이그레이션 & 초기 마스터 데이터 (평창꽃순이김치 기준 샘플)

### 2.2 Out of Scope

- 프론트엔드 UI/UX 설계
- 인증/권한 상세 구현 (Auth 모듈은 별도 Plan 예정)
- AI 모델 학습 파이프라인 내부 설계
- ERP 연동 인터페이스 (Phase 2 예정)

---

## 3. Requirements

### 3.1 Functional Requirements

| ID | 요구사항 | 우선순위 | 상태 |
|----|----------|----------|------|
| FR-01 | 품목(Items) 마스터: 원자재/부자재/완제품 3분류, 단위/규격 관리 | Must | Pending |
| FR-02 | 거래처(Partners) 마스터: 납품처/구매처 분류, 담당자/연락처 관리 | Must | Pending |
| FR-03 | 설비(Equipment) 마스터: 공정 단계별 설비, 가동 상태 관리 | Must | Pending |
| FR-04 | 입고(Receiving) 관리: 원자재 입고, 차량/공급업체 연계 | Must | Pending |
| FR-05 | 검사(Inspection) 관리: 입고/공정/출하 3단계 검사 기록 | Must | Pending |
| FR-06 | 재고(Inventory) 관리: 실시간 재고 현황, 로케이션별 추적 | Must | Pending |
| FR-07 | 생산계획(ProductionPlan): 일/주 계획, 품목-수량-설비 연계 | Must | Pending |
| FR-08 | 생산실적(ProductionResult): 실제 생산량, 불량률, 공정 파라미터 기록 | Must | Pending |
| FR-09 | 출하(Shipment) 관리: 납품 기록, 차량/거래처 연계, 추적 | Must | Pending |
| FR-10 | AI이상(AnomalyLog) 관리: AI 감지 이상 기록, 조치 내역 추적 | Must | Pending |
| FR-11 | 시계열 센서 데이터: 온도/습도/중량 실시간 수집 (InfluxDB) | Must | Pending |
| FR-12 | Redis 캐싱: 재고 현황, 설비 상태, 대시보드 집계 데이터 | Should | Pending |
| FR-13 | WebSocket 실시간 이벤트: 이상 알림, 생산 현황 Push | Should | Pending |
| FR-14 | 초기 마스터 데이터 시드: 평창꽃순이김치 기준 샘플 데이터 | Must | Pending |

### 3.2 Non-Functional Requirements

| 카테고리 | 기준 | 측정 방법 |
|----------|------|-----------|
| 성능 | API 응답시간 < 200ms (P95), 재고 조회 < 50ms (캐시) | APM 모니터링 |
| 가용성 | 생산 시간대(06:00~22:00) 99.5% 이상 | Uptime 모니터링 |
| 데이터 정합성 | FK 제약, 트랜잭션 처리, ACID 보장 | DB 감사 로그 |
| 보안 | API Key / JWT, 역할별 접근 제어, HTTPS | 보안 감사 |
| 확장성 | 설비 100대, 품목 1,000종, 일 거래 10,000건 처리 | 부하 테스트 |
| HACCP | 검사 기록 3년 보존, 이력 추적성 보장 | 감사 추적 로그 |

---

## 4. 핵심 데이터 모델 (ERD 텍스트 표현)

### 4.1 테이블 정의

#### 4.1.1 items (품목)

```sql
CREATE TABLE items (
    item_id         SERIAL          PRIMARY KEY,
    item_code       VARCHAR(20)     NOT NULL UNIQUE,       -- 품목코드 (예: RM-001)
    item_name       VARCHAR(100)    NOT NULL,              -- 품목명 (배추, 절임배추, 포기김치 5kg)
    item_type       VARCHAR(20)     NOT NULL               -- 분류: RAW_MATERIAL(원자재) / SUB_MATERIAL(부자재) / FINISHED(완제품)
                    CHECK (item_type IN ('RAW_MATERIAL', 'SUB_MATERIAL', 'FINISHED')),
    unit            VARCHAR(10)     NOT NULL,              -- 단위 (kg, ea, box)
    spec            VARCHAR(200),                          -- 규격 (예: 10kg/포대, 5kg/박스)
    standard_price  NUMERIC(15,2),                         -- 표준단가
    min_stock_qty   NUMERIC(15,3)   DEFAULT 0,             -- 최소재고수량 (재주문점)
    shelf_life_days INTEGER,                               -- 유통기한(일수)
    storage_temp    NUMERIC(5,2),                          -- 보관온도(℃)
    haccp_required  BOOLEAN         DEFAULT FALSE,         -- HACCP 관리 대상 여부
    is_active       BOOLEAN         DEFAULT TRUE,
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW()
);
-- 인덱스
CREATE INDEX idx_items_type ON items(item_type);
CREATE INDEX idx_items_code ON items(item_code);
```

#### 4.1.2 partners (거래처)

```sql
CREATE TABLE partners (
    partner_id      SERIAL          PRIMARY KEY,
    partner_code    VARCHAR(20)     NOT NULL UNIQUE,       -- 거래처코드 (예: V-001, C-001)
    partner_name    VARCHAR(100)    NOT NULL,              -- 거래처명
    partner_type    VARCHAR(20)     NOT NULL               -- 분류: VENDOR(구매처) / CUSTOMER(납품처) / BOTH
                    CHECK (partner_type IN ('VENDOR', 'CUSTOMER', 'BOTH')),
    business_no     VARCHAR(20),                           -- 사업자번호
    ceo_name        VARCHAR(50),                           -- 대표자명
    contact_name    VARCHAR(50),                           -- 담당자명
    contact_phone   VARCHAR(20),                           -- 담당자 전화
    contact_email   VARCHAR(100),                          -- 담당자 이메일
    address         TEXT,                                  -- 주소
    delivery_terms  VARCHAR(200),                          -- 납품 조건 (납품 요일, 리드타임 등)
    payment_terms   VARCHAR(100),                          -- 결제 조건
    grade           VARCHAR(10)     DEFAULT 'B'            -- 거래처 등급: A/B/C
                    CHECK (grade IN ('A', 'B', 'C')),
    is_active       BOOLEAN         DEFAULT TRUE,
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_partners_type ON partners(partner_type);
```

#### 4.1.3 equipment (설비)

```sql
CREATE TABLE equipment (
    equip_id        SERIAL          PRIMARY KEY,
    equip_code      VARCHAR(20)     NOT NULL UNIQUE,       -- 설비코드 (예: EQ-001)
    equip_name      VARCHAR(100)    NOT NULL,              -- 설비명 (절임조 1호, 양념믹서 1호)
    process_step    VARCHAR(50)     NOT NULL,              -- 공정단계: SALTING(절임)/SEASONING(양념)/FERMENT(발효)/PACKING(포장)/STORAGE(보관)
                    CHECK (process_step IN ('SALTING','SEASONING','FERMENT','PACKING','STORAGE','OTHER')),
    capacity        NUMERIC(10,2),                         -- 용량 (kg)
    capacity_unit   VARCHAR(10)     DEFAULT 'kg',
    location        VARCHAR(100),                          -- 설치 위치 (1공장 A구역)
    manufacturer    VARCHAR(100),                          -- 제조사
    model_no        VARCHAR(100),                          -- 모델번호
    install_date    DATE,                                  -- 설치일자
    last_pm_date    DATE,                                  -- 최근 예방정비일
    next_pm_date    DATE,                                  -- 다음 예방정비 예정일
    status          VARCHAR(20)     DEFAULT 'IDLE'         -- 상태: RUNNING(가동)/IDLE(대기)/MAINTENANCE(정비)/BREAKDOWN(고장)
                    CHECK (status IN ('RUNNING','IDLE','MAINTENANCE','BREAKDOWN')),
    oee_target      NUMERIC(5,2)    DEFAULT 85.00,         -- OEE 목표(%)
    sensor_tags     JSONB,                                 -- 연결된 센서 태그 목록 (InfluxDB 태그)
    is_active       BOOLEAN         DEFAULT TRUE,
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_equipment_process ON equipment(process_step);
CREATE INDEX idx_equipment_status ON equipment(status);
```

#### 4.1.4 receiving (입고)

```sql
CREATE TABLE receiving (
    receive_id      SERIAL          PRIMARY KEY,
    receive_no      VARCHAR(30)     NOT NULL UNIQUE,       -- 입고번호 (예: RCV-20260424-001)
    receive_date    DATE            NOT NULL,              -- 입고일자
    partner_id      INTEGER         NOT NULL REFERENCES partners(partner_id),
    vehicle_no      VARCHAR(20),                           -- 차량번호
    driver_name     VARCHAR(50),                           -- 기사명
    po_no           VARCHAR(30),                           -- 발주번호 (연계 시)
    status          VARCHAR(20)     DEFAULT 'PENDING'      -- 상태: PENDING(대기)/INSPECTING(검사중)/ACCEPTED(합격)/REJECTED(반품)
                    CHECK (status IN ('PENDING','INSPECTING','ACCEPTED','REJECTED')),
    total_amount    NUMERIC(15,2),                         -- 총금액
    notes           TEXT,                                  -- 비고
    received_by     VARCHAR(50),                           -- 입고 담당자
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_receiving_date ON receiving(receive_date);
CREATE INDEX idx_receiving_partner ON receiving(partner_id);

CREATE TABLE receiving_items (
    receive_item_id SERIAL          PRIMARY KEY,
    receive_id      INTEGER         NOT NULL REFERENCES receiving(receive_id) ON DELETE CASCADE,
    item_id         INTEGER         NOT NULL REFERENCES items(item_id),
    ordered_qty     NUMERIC(15,3),                         -- 발주수량
    received_qty    NUMERIC(15,3)   NOT NULL,              -- 입고수량
    unit_price      NUMERIC(15,2),                         -- 단가
    lot_no          VARCHAR(50),                           -- LOT번호
    expiry_date     DATE,                                  -- 유통기한
    storage_location VARCHAR(50),                          -- 입고 보관위치
    created_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_recv_items_receive ON receiving_items(receive_id);
CREATE INDEX idx_recv_items_item ON receiving_items(item_id);
```

#### 4.1.5 inspection (검사)

```sql
CREATE TABLE inspection (
    inspect_id      SERIAL          PRIMARY KEY,
    inspect_no      VARCHAR(30)     NOT NULL UNIQUE,       -- 검사번호
    inspect_type    VARCHAR(20)     NOT NULL               -- 검사유형: INCOMING(입고)/PROCESS(공정)/OUTGOING(출하)
                    CHECK (inspect_type IN ('INCOMING','PROCESS','OUTGOING')),
    inspect_date    TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    ref_id          INTEGER,                               -- 참조ID (receive_id 또는 production_result_id 또는 shipment_id)
    ref_type        VARCHAR(20),                           -- 참조유형: RECEIVING/PRODUCTION/SHIPMENT
    item_id         INTEGER         REFERENCES items(item_id),
    lot_no          VARCHAR(50),
    sample_qty      NUMERIC(15,3),                         -- 검사 시료량
    result          VARCHAR(20)     NOT NULL DEFAULT 'PENDING'
                    CHECK (result IN ('PENDING','PASS','FAIL','CONDITIONAL')),  -- 합격/불합격/조건부합격
    inspector       VARCHAR(50)     NOT NULL,              -- 검사자
    -- HACCP 항목별 기록 (JSONB)
    haccp_items     JSONB,
    -- 예시: {"temperature": 4.2, "salinity": 2.1, "ph": 4.5, "coliform": "ND", "appearance": "양호"}
    defect_qty      NUMERIC(15,3)   DEFAULT 0,             -- 불량수량
    defect_reason   TEXT,                                  -- 불량사유
    action_taken    TEXT,                                  -- 조치사항
    approved_by     VARCHAR(50),                           -- 승인자
    notes           TEXT,
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_inspection_type ON inspection(inspect_type);
CREATE INDEX idx_inspection_date ON inspection(inspect_date);
CREATE INDEX idx_inspection_ref ON inspection(ref_type, ref_id);
CREATE INDEX idx_inspection_result ON inspection(result);
```

#### 4.1.6 inventory (재고)

```sql
CREATE TABLE inventory (
    inventory_id    SERIAL          PRIMARY KEY,
    item_id         INTEGER         NOT NULL REFERENCES items(item_id),
    lot_no          VARCHAR(50),
    location        VARCHAR(50)     NOT NULL DEFAULT 'DEFAULT',  -- 보관위치 (냉장창고A, 원료창고B)
    quantity        NUMERIC(15,3)   NOT NULL DEFAULT 0,          -- 현재수량
    unit            VARCHAR(10)     NOT NULL,
    expiry_date     DATE,                                        -- 유통기한
    status          VARCHAR(20)     DEFAULT 'AVAILABLE'          -- 상태: AVAILABLE/RESERVED/QUARANTINE(검역중)/DISPOSED
                    CHECK (status IN ('AVAILABLE','RESERVED','QUARANTINE','DISPOSED')),
    last_count_date TIMESTAMPTZ,                                 -- 최근 재고실사일
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW(),
    UNIQUE (item_id, lot_no, location)
);
CREATE INDEX idx_inventory_item ON inventory(item_id);
CREATE INDEX idx_inventory_location ON inventory(location);
CREATE INDEX idx_inventory_expiry ON inventory(expiry_date);

CREATE TABLE inventory_transactions (
    txn_id          SERIAL          PRIMARY KEY,
    item_id         INTEGER         NOT NULL REFERENCES items(item_id),
    lot_no          VARCHAR(50),
    location        VARCHAR(50),
    txn_type        VARCHAR(30)     NOT NULL,              -- IN(입고)/OUT(출고)/ADJUST(조정)/TRANSFER(이동)/CONSUME(소비)
    quantity        NUMERIC(15,3)   NOT NULL,              -- 변동수량 (양수: 입고, 음수: 출고)
    ref_type        VARCHAR(30),                           -- 참조유형
    ref_id          INTEGER,                               -- 참조ID
    before_qty      NUMERIC(15,3),                         -- 변동 전 수량
    after_qty       NUMERIC(15,3),                         -- 변동 후 수량
    processed_by    VARCHAR(50),
    notes           TEXT,
    created_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_inv_txn_item ON inventory_transactions(item_id);
CREATE INDEX idx_inv_txn_type ON inventory_transactions(txn_type);
CREATE INDEX idx_inv_txn_date ON inventory_transactions(created_at);
```

#### 4.1.7 production_plan (생산계획)

```sql
CREATE TABLE production_plan (
    plan_id         SERIAL          PRIMARY KEY,
    plan_no         VARCHAR(30)     NOT NULL UNIQUE,       -- 계획번호 (예: PP-20260424-001)
    plan_type       VARCHAR(10)     NOT NULL               -- 계획유형: DAILY(일계획) / WEEKLY(주계획)
                    CHECK (plan_type IN ('DAILY','WEEKLY')),
    plan_date       DATE            NOT NULL,              -- 계획일자 (일계획: 해당일, 주계획: 주 시작일)
    item_id         INTEGER         NOT NULL REFERENCES items(item_id),
    equip_id        INTEGER         REFERENCES equipment(equip_id),
    planned_qty     NUMERIC(15,3)   NOT NULL,              -- 계획수량
    unit            VARCHAR(10)     NOT NULL,
    start_time      TIMESTAMPTZ,                           -- 계획 시작시간
    end_time        TIMESTAMPTZ,                           -- 계획 종료시간
    shift           VARCHAR(10),                           -- 교대: DAY(주간)/NIGHT(야간)
                    CHECK (shift IN ('DAY','NIGHT','ALL')),
    priority        INTEGER         DEFAULT 5,             -- 우선순위 (1=최고, 10=최저)
    status          VARCHAR(20)     DEFAULT 'PLANNED'
                    CHECK (status IN ('PLANNED','IN_PROGRESS','COMPLETED','CANCELLED')),
    created_by      VARCHAR(50),
    approved_by     VARCHAR(50),
    notes           TEXT,
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_prodplan_date ON production_plan(plan_date);
CREATE INDEX idx_prodplan_item ON production_plan(item_id);
CREATE INDEX idx_prodplan_status ON production_plan(status);
```

#### 4.1.8 production_result (생산실적)

```sql
CREATE TABLE production_result (
    result_id       SERIAL          PRIMARY KEY,
    result_no       VARCHAR(30)     NOT NULL UNIQUE,       -- 실적번호
    plan_id         INTEGER         REFERENCES production_plan(plan_id),
    item_id         INTEGER         NOT NULL REFERENCES items(item_id),
    equip_id        INTEGER         REFERENCES equipment(equip_id),
    lot_no          VARCHAR(50)     NOT NULL,              -- 생산 LOT번호
    production_date DATE            NOT NULL,
    start_time      TIMESTAMPTZ,
    end_time        TIMESTAMPTZ,
    planned_qty     NUMERIC(15,3),                         -- 계획수량
    produced_qty    NUMERIC(15,3)   NOT NULL,              -- 생산수량
    good_qty        NUMERIC(15,3),                         -- 양품수량
    defect_qty      NUMERIC(15,3)   DEFAULT 0,             -- 불량수량
    waste_qty       NUMERIC(15,3)   DEFAULT 0,             -- 폐기수량
    -- 공정 파라미터 (김치 제조 특화)
    process_params  JSONB,
    -- 예시: {"salinity_pct": 2.1, "seasoning_ratio": 15.5, "ferment_temp": 4.0,
    --        "ferment_hours": 24, "initial_ph": 5.8, "final_ph": 4.3}
    achievement_rate NUMERIC(5,2)   GENERATED ALWAYS AS
                    (CASE WHEN planned_qty > 0 THEN (produced_qty / planned_qty * 100) ELSE 0 END) STORED,
    defect_rate     NUMERIC(5,2)    GENERATED ALWAYS AS
                    (CASE WHEN produced_qty > 0 THEN (defect_qty / produced_qty * 100) ELSE 0 END) STORED,
    operator        VARCHAR(50),
    supervisor      VARCHAR(50),
    notes           TEXT,
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_prodresult_date ON production_result(production_date);
CREATE INDEX idx_prodresult_item ON production_result(item_id);
CREATE INDEX idx_prodresult_lot ON production_result(lot_no);
CREATE INDEX idx_prodresult_plan ON production_result(plan_id);
```

#### 4.1.9 shipment (출하)

```sql
CREATE TABLE shipment (
    shipment_id     SERIAL          PRIMARY KEY,
    shipment_no     VARCHAR(30)     NOT NULL UNIQUE,       -- 출하번호 (예: SHP-20260424-001)
    shipment_date   DATE            NOT NULL,
    partner_id      INTEGER         NOT NULL REFERENCES partners(partner_id),
    delivery_address TEXT,                                 -- 배송지
    vehicle_no      VARCHAR(20),
    driver_name     VARCHAR(50),
    delivery_date   DATE,                                  -- 납품 예정일
    actual_delivery_date DATE,                             -- 실제 납품일
    status          VARCHAR(20)     DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING','LOADING','SHIPPED','DELIVERED','RETURNED')),
    total_amount    NUMERIC(15,2),
    invoice_no      VARCHAR(50),                           -- 세금계산서번호
    notes           TEXT,
    shipped_by      VARCHAR(50),
    created_at      TIMESTAMPTZ     DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_shipment_date ON shipment(shipment_date);
CREATE INDEX idx_shipment_partner ON shipment(partner_id);
CREATE INDEX idx_shipment_status ON shipment(status);

CREATE TABLE shipment_items (
    ship_item_id    SERIAL          PRIMARY KEY,
    shipment_id     INTEGER         NOT NULL REFERENCES shipment(shipment_id) ON DELETE CASCADE,
    item_id         INTEGER         NOT NULL REFERENCES items(item_id),
    lot_no          VARCHAR(50),
    ordered_qty     NUMERIC(15,3),                         -- 주문수량
    shipped_qty     NUMERIC(15,3)   NOT NULL,              -- 출하수량
    unit_price      NUMERIC(15,2),
    expiry_date     DATE,
    created_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_ship_items_shipment ON shipment_items(shipment_id);
```

#### 4.1.10 anomaly_log (AI이상 로그)

```sql
CREATE TABLE anomaly_log (
    anomaly_id      SERIAL          PRIMARY KEY,
    detected_at     TIMESTAMPTZ     NOT NULL DEFAULT NOW(), -- 이상 감지시각
    equip_id        INTEGER         REFERENCES equipment(equip_id),
    item_id         INTEGER         REFERENCES items(item_id),
    anomaly_type    VARCHAR(50)     NOT NULL,              -- 이상유형: TEMPERATURE/SALINITY/WEIGHT/SPEED/VIBRATION/QUALITY/OTHER
    severity        VARCHAR(10)     NOT NULL DEFAULT 'MEDIUM'
                    CHECK (severity IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    ai_model        VARCHAR(100),                          -- 감지 AI 모델명
    confidence      NUMERIC(5,4),                          -- AI 신뢰도 (0~1)
    sensor_tag      VARCHAR(100),                          -- InfluxDB 센서 태그
    measured_value  NUMERIC(15,4),                         -- 측정값
    threshold_value NUMERIC(15,4),                         -- 임계값
    unit            VARCHAR(20),                           -- 측정단위
    description     TEXT,                                  -- 이상 설명
    status          VARCHAR(20)     DEFAULT 'OPEN'
                    CHECK (status IN ('OPEN','ACKNOWLEDGED','RESOLVED','FALSE_ALARM')),
    acknowledged_by VARCHAR(50),
    acknowledged_at TIMESTAMPTZ,
    resolved_by     VARCHAR(50),
    resolved_at     TIMESTAMPTZ,
    resolution_note TEXT,                                  -- 조치 내용
    influx_ref      VARCHAR(200),                          -- InfluxDB 참조 쿼리
    created_at      TIMESTAMPTZ     DEFAULT NOW()
);
CREATE INDEX idx_anomaly_detected ON anomaly_log(detected_at);
CREATE INDEX idx_anomaly_equip ON anomaly_log(equip_id);
CREATE INDEX idx_anomaly_severity ON anomaly_log(severity);
CREATE INDEX idx_anomaly_status ON anomaly_log(status);
CREATE INDEX idx_anomaly_type ON anomaly_log(anomaly_type);
```

### 4.2 테이블 관계 (ERD 카디널리티)

```
[partners] 1 ──< N [receiving]           -- 거래처 1개 : 입고 N건
[receiving] 1 ──< N [receiving_items]    -- 입고 1건 : 품목 N개
[items] 1 ──< N [receiving_items]        -- 품목 1개 : 입고품목 N개
[items] 1 ──< N [inventory]              -- 품목 1개 : 재고위치 N개
[items] 1 ──< N [inventory_transactions] -- 품목 1개 : 거래내역 N개
[inspection] N ── 1 [items]              -- 검사 N건 : 품목 1개
[production_plan] 1 ──< N [production_result] -- 계획 1개 : 실적 N개
[items] 1 ──< N [production_plan]        -- 품목 1개 : 계획 N개
[equipment] 1 ──< N [production_plan]    -- 설비 1개 : 계획 N개
[equipment] 1 ──< N [production_result]  -- 설비 1개 : 실적 N개
[partners] 1 ──< N [shipment]            -- 거래처 1개 : 출하 N건
[shipment] 1 ──< N [shipment_items]      -- 출하 1건 : 품목 N개
[equipment] 1 ──< N [anomaly_log]        -- 설비 1개 : 이상로그 N개
```

---

## 5. API 엔드포인트 목록

### 5.1 품목 (Items) - /api/v1/items

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/items | 품목 목록 조회 | item_type, is_active, search, page, limit |
| GET | /api/v1/items/:id | 품목 단건 조회 | - |
| POST | /api/v1/items | 품목 등록 | Body: item_code, item_name, item_type, unit, spec |
| PUT | /api/v1/items/:id | 품목 수정 | Body: 수정 필드 |
| DELETE | /api/v1/items/:id | 품목 삭제(비활성) | - |
| GET | /api/v1/items/:id/inventory | 품목별 재고 현황 | - |
| GET | /api/v1/items/low-stock | 최소재고 미달 목록 | - |

### 5.2 거래처 (Partners) - /api/v1/partners

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/partners | 거래처 목록 | partner_type, is_active, search, grade |
| GET | /api/v1/partners/:id | 거래처 단건 조회 | - |
| POST | /api/v1/partners | 거래처 등록 | Body: partner_code, partner_name, partner_type |
| PUT | /api/v1/partners/:id | 거래처 수정 | - |
| DELETE | /api/v1/partners/:id | 거래처 비활성 | - |
| GET | /api/v1/partners/:id/receivings | 거래처별 입고이력 | date_from, date_to |
| GET | /api/v1/partners/:id/shipments | 거래처별 출하이력 | date_from, date_to |

### 5.3 설비 (Equipment) - /api/v1/equipment

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/equipment | 설비 목록 | process_step, status, is_active |
| GET | /api/v1/equipment/:id | 설비 단건 조회 | - |
| POST | /api/v1/equipment | 설비 등록 | Body: equip_code, equip_name, process_step |
| PUT | /api/v1/equipment/:id | 설비 수정 | - |
| PUT | /api/v1/equipment/:id/status | 설비 상태 변경 | Body: status, reason |
| GET | /api/v1/equipment/:id/anomalies | 설비별 이상이력 | date_from, date_to, severity |
| GET | /api/v1/equipment/:id/oee | 설비 OEE 지표 | date, period(day/week/month) |
| GET | /api/v1/equipment/status-summary | 설비 가동 현황 요약 | - |

### 5.4 입고 (Receiving) - /api/v1/receiving

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/receiving | 입고 목록 | date_from, date_to, partner_id, status |
| GET | /api/v1/receiving/:id | 입고 단건 조회 | - |
| POST | /api/v1/receiving | 입고 등록 | Body: receive_date, partner_id, items[] |
| PUT | /api/v1/receiving/:id | 입고 수정 | - |
| PUT | /api/v1/receiving/:id/status | 입고 상태 변경 | Body: status |
| POST | /api/v1/receiving/:id/accept | 입고 확정 (재고 반영) | - |
| POST | /api/v1/receiving/:id/reject | 입고 반품 처리 | Body: reason |

### 5.5 검사 (Inspection) - /api/v1/inspection

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/inspection | 검사 목록 | inspect_type, result, date_from, date_to |
| GET | /api/v1/inspection/:id | 검사 단건 조회 | - |
| POST | /api/v1/inspection | 검사 기록 등록 | Body: inspect_type, ref_id, ref_type, item_id, haccp_items |
| PUT | /api/v1/inspection/:id | 검사 결과 수정 | - |
| PUT | /api/v1/inspection/:id/approve | 검사 승인 | Body: approved_by |
| GET | /api/v1/inspection/haccp-report | HACCP 검사 보고서 | date_from, date_to, inspect_type |
| GET | /api/v1/inspection/pass-rate | 검사 합격률 통계 | period, inspect_type |

### 5.6 재고 (Inventory) - /api/v1/inventory

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/inventory | 재고 현황 목록 | item_type, location, status |
| GET | /api/v1/inventory/:item_id | 품목별 재고 | - |
| POST | /api/v1/inventory/adjust | 재고 조정 | Body: item_id, lot_no, location, qty, reason |
| GET | /api/v1/inventory/transactions | 재고 거래내역 | item_id, txn_type, date_from, date_to |
| GET | /api/v1/inventory/expiry-alert | 유통기한 임박 목록 | days_ahead (default: 7) |
| GET | /api/v1/inventory/lot/:lot_no | LOT 추적 조회 | - |
| POST | /api/v1/inventory/count | 재고 실사 등록 | Body: items[{item_id, lot_no, location, actual_qty}] |

### 5.7 생산계획 (Production Plan) - /api/v1/production/plans

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/production/plans | 계획 목록 | plan_type, plan_date, status |
| GET | /api/v1/production/plans/:id | 계획 단건 조회 | - |
| POST | /api/v1/production/plans | 계획 등록 | Body: plan_type, plan_date, item_id, planned_qty, equip_id |
| PUT | /api/v1/production/plans/:id | 계획 수정 | - |
| PUT | /api/v1/production/plans/:id/approve | 계획 승인 | Body: approved_by |
| PUT | /api/v1/production/plans/:id/cancel | 계획 취소 | Body: reason |
| GET | /api/v1/production/plans/weekly | 주간 생산계획 | week_start (YYYY-MM-DD) |
| GET | /api/v1/production/plans/daily | 일일 생산계획 | date |

### 5.8 생산실적 (Production Result) - /api/v1/production/results

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/production/results | 실적 목록 | date_from, date_to, item_id, equip_id |
| GET | /api/v1/production/results/:id | 실적 단건 조회 | - |
| POST | /api/v1/production/results | 실적 등록 | Body: plan_id, item_id, produced_qty, process_params |
| PUT | /api/v1/production/results/:id | 실적 수정 | - |
| GET | /api/v1/production/results/summary | 생산 실적 요약 | date, period |
| GET | /api/v1/production/results/achievement | 달성률 리포트 | date_from, date_to |
| GET | /api/v1/production/results/:id/traceability | LOT 이력 추적 | - |

### 5.9 출하 (Shipment) - /api/v1/shipment

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/shipment | 출하 목록 | date_from, date_to, partner_id, status |
| GET | /api/v1/shipment/:id | 출하 단건 조회 | - |
| POST | /api/v1/shipment | 출하 등록 | Body: shipment_date, partner_id, items[] |
| PUT | /api/v1/shipment/:id | 출하 수정 | - |
| PUT | /api/v1/shipment/:id/status | 출하 상태 변경 | Body: status |
| POST | /api/v1/shipment/:id/confirm | 출하 확정 (재고 차감) | - |
| GET | /api/v1/shipment/delivery-schedule | 납품 일정 | date_from, date_to |

### 5.10 AI 이상 (Anomaly) - /api/v1/anomaly

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/anomaly | 이상 로그 목록 | severity, status, equip_id, date_from, date_to |
| GET | /api/v1/anomaly/:id | 이상 단건 조회 | - |
| POST | /api/v1/anomaly | 이상 등록 (AI 감지 자동) | Body: equip_id, anomaly_type, severity, measured_value |
| PUT | /api/v1/anomaly/:id/acknowledge | 이상 인지 처리 | Body: acknowledged_by |
| PUT | /api/v1/anomaly/:id/resolve | 이상 해결 처리 | Body: resolved_by, resolution_note |
| GET | /api/v1/anomaly/statistics | 이상 통계 | period, equip_id, anomaly_type |
| GET | /api/v1/anomaly/open | 미처리 이상 목록 | severity |

### 5.11 대시보드 (Dashboard) - /api/v1/dashboard

| Method | 경로 | 설명 | 주요 파라미터 |
|--------|------|------|---------------|
| GET | /api/v1/dashboard/overview | 전체 현황 요약 | - |
| GET | /api/v1/dashboard/production-status | 실시간 생산 현황 | - |
| GET | /api/v1/dashboard/equipment-status | 설비 가동 현황 | - |
| GET | /api/v1/dashboard/inventory-alert | 재고 알림 현황 | - |
| GET | /api/v1/dashboard/quality-trend | 품질 트렌드 | period |
| GET | /api/v1/dashboard/kpi | KPI 지표 | date |

---

## 6. 실시간 데이터 요구사항

### 6.1 InfluxDB v2 시계열 데이터

#### 측정값(Measurement) 정의

```
# 1. 설비 센서 데이터
Measurement: equipment_sensors
Tags:
  - equip_id: "EQ-001"          (설비코드)
  - equip_name: "절임조1호"
  - process_step: "SALTING"
  - location: "1공장A"
Fields:
  - temperature: float           (온도 ℃)
  - humidity: float              (습도 %)
  - weight: float                (중량 kg)
  - motor_rpm: float             (모터 RPM)
  - vibration: float             (진동 mm/s)
  - power_kw: float              (전력 kW)
  - salinity: float              (염도 % - 절임 공정)
  - ph: float                    (pH - 발효 공정)
수집주기: 30초

# 2. 냉장 창고 환경 센서
Measurement: storage_environment
Tags:
  - location: "냉장창고A"
  - sensor_id: "SENS-001"
Fields:
  - temperature: float           (온도 ℃)
  - humidity: float              (습도 %)
  - co2_ppm: float               (CO2 농도)
  - door_open: integer           (문 열림: 0/1)
수집주기: 60초

# 3. 생산 라인 지표
Measurement: production_metrics
Tags:
  - equip_id: "EQ-003"
  - item_code: "FG-001"
  - shift: "DAY"
Fields:
  - output_count: integer        (생산 개수)
  - defect_count: integer        (불량 개수)
  - cycle_time_sec: float        (싸이클타임 초)
  - oee: float                   (OEE %)
  - availability: float          (가동률 %)
  - performance: float           (성능률 %)
  - quality: float               (품질률 %)
수집주기: 5분

# 4. 에너지 사용량
Measurement: energy_usage
Tags:
  - area: "1공장"
  - meter_id: "EM-001"
Fields:
  - kwh: float                   (전력 사용량 kWh)
  - water_ton: float             (용수 사용량 ton)
수집주기: 15분
```

#### InfluxDB 보존 정책 (Retention Policy)

| 데이터 종류 | 보존 기간 | 집계 방식 |
|-------------|-----------|-----------|
| 원본 센서 데이터 | 30일 | Raw |
| 1시간 집계 | 1년 | 평균/최대/최소 |
| 일 집계 | 3년 | 평균/최대/최소 |

### 6.2 Redis 캐싱 전략

```
# 캐싱 대상 및 TTL 정책

Key Pattern                          TTL      데이터
─────────────────────────────────────────────────────────
mes:inventory:summary                60s      전체 재고 현황 요약
mes:inventory:item:{item_id}         30s      품목별 재고 수량
mes:inventory:low-stock              120s     최소재고 미달 목록
mes:equipment:status:all             10s      전체 설비 가동 상태
mes:equipment:status:{equip_id}      10s      개별 설비 상태
mes:anomaly:open:count               5s       미처리 이상 건수
mes:anomaly:open:critical            5s       CRITICAL 이상 목록
mes:dashboard:overview               30s      대시보드 전체 현황
mes:dashboard:production:{date}      60s      일일 생산 현황
mes:production:plan:{date}           300s     일일 생산계획
mes:items:master                     3600s    품목 마스터 전체
mes:partners:master                  3600s    거래처 마스터 전체
mes:session:{session_id}             1800s    사용자 세션

# 캐시 무효화 트리거
- 재고 변동 시 → mes:inventory:* 무효화
- 설비 상태 변경 시 → mes:equipment:status:* 무효화
- 이상 신규/해결 시 → mes:anomaly:* 무효화
- 생산실적 등록 시 → mes:dashboard:*, mes:production:* 무효화
```

### 6.3 WebSocket 실시간 이벤트

```
# WebSocket 채널 및 이벤트 목록

채널: /ws/production
  이벤트:
  - production.started      { plan_id, equip_id, item_id, start_time }
  - production.updated      { result_id, produced_qty, defect_qty, achievement_rate }
  - production.completed    { result_id, total_qty, defect_rate }
  발행주기: 변경 시 즉시

채널: /ws/equipment
  이벤트:
  - equipment.status_changed  { equip_id, old_status, new_status, reason }
  - equipment.sensor_alert    { equip_id, sensor_tag, value, threshold, severity }
  - equipment.pm_due          { equip_id, equip_name, next_pm_date }
  발행주기: 변경 시 즉시

채널: /ws/anomaly
  이벤트:
  - anomaly.detected          { anomaly_id, equip_id, anomaly_type, severity, description }
  - anomaly.acknowledged      { anomaly_id, acknowledged_by }
  - anomaly.resolved          { anomaly_id, resolved_by, resolution_note }
  발행주기: 변경 시 즉시

채널: /ws/inventory
  이벤트:
  - inventory.low_stock       { item_id, item_name, current_qty, min_qty }
  - inventory.expiry_alert    { item_id, lot_no, expiry_date, days_remaining }
  발행주기: 변경 시 즉시 + 06:00 정기 알림

채널: /ws/dashboard
  이벤트:
  - dashboard.refresh         { timestamp, kpi: {...} }
  발행주기: 60초
```

---

## 7. 데이터 마이그레이션 & 초기 데이터

### 7.1 마스터 데이터 (시드 데이터)

#### 품목 마스터 (평창꽃순이김치 기준)

```sql
-- 원자재
INSERT INTO items (item_code, item_name, item_type, unit, spec, min_stock_qty, shelf_life_days, storage_temp, haccp_required) VALUES
('RM-001', '배추',       'RAW_MATERIAL', 'kg',  '포기배추 1kg이상', 500,  3,  5.0, TRUE),
('RM-002', '절임배추',   'RAW_MATERIAL', 'kg',  '1.5~2kg/포기',     300,  2,  4.0, TRUE),
('RM-003', '무',         'RAW_MATERIAL', 'kg',  '1kg이상',          200, 14,  5.0, TRUE),
('RM-004', '고추가루',   'RAW_MATERIAL', 'kg',  '태양초분말',       100, 365, 15.0, TRUE),
('RM-005', '마늘',       'RAW_MATERIAL', 'kg',  '깐마늘',           50,  30,  4.0, TRUE),
('RM-006', '생강',       'RAW_MATERIAL', 'kg',  '세척생강',         30,  20,  4.0, TRUE),
('RM-007', '젓갈(멸치)', 'RAW_MATERIAL', 'kg',  '국산멸치액젓',     80, 730,  4.0, TRUE),
('RM-008', '파',         'RAW_MATERIAL', 'kg',  '대파',             40,  7,   4.0, FALSE),
('RM-009', '양파',       'RAW_MATERIAL', 'kg',  '국산양파',         80,  60, 10.0, FALSE),
('RM-010', '소금',       'RAW_MATERIAL', 'kg',  '천일염',           200, 1825,20.0, FALSE);

-- 부자재
INSERT INTO items (item_code, item_name, item_type, unit, spec, min_stock_qty, haccp_required) VALUES
('SM-001', '포장박스(5kg)',   'SUB_MATERIAL', 'ea', '5kg용 골판지박스',  500, FALSE),
('SM-002', '포장박스(10kg)',  'SUB_MATERIAL', 'ea', '10kg용 골판지박스', 300, FALSE),
('SM-003', 'PE필름',          'SUB_MATERIAL', 'm',  '식품용 PE필름',     200, TRUE),
('SM-004', '라벨스티커',      'SUB_MATERIAL', 'ea', '제품라벨',          1000,FALSE),
('SM-005', '비닐팩(2kg)',     'SUB_MATERIAL', 'ea', '2kg용 식품비닐',    500, TRUE);

-- 완제품
INSERT INTO items (item_code, item_name, item_type, unit, spec, shelf_life_days, storage_temp, haccp_required) VALUES
('FG-001', '포기김치 2kg',  'FINISHED', 'box', '2kg/박스, 냉장보관', 180, 4.0, TRUE),
('FG-002', '포기김치 5kg',  'FINISHED', 'box', '5kg/박스, 냉장보관', 180, 4.0, TRUE),
('FG-003', '포기김치 10kg', 'FINISHED', 'box', '10kg/박스, 냉장보관',180, 4.0, TRUE),
('FG-004', '깍두기 2kg',    'FINISHED', 'box', '2kg/박스, 냉장보관', 150, 4.0, TRUE),
('FG-005', '총각김치 2kg',  'FINISHED', 'box', '2kg/박스, 냉장보관', 120, 4.0, TRUE),
('FG-006', '나박김치 1kg',  'FINISHED', 'box', '1kg/봉지, 냉장보관', 60,  4.0, TRUE),
('FG-007', '동치미 2kg',    'FINISHED', 'box', '2kg/봉지, 냉장보관', 90,  4.0, TRUE);
```

#### 거래처 마스터

```sql
-- 구매처 (원자재 공급업체)
INSERT INTO partners (partner_code, partner_name, partner_type, contact_name, contact_phone, delivery_terms, grade) VALUES
('V-001', '평창농협',       'VENDOR',   '김농협', '033-332-1001', '월수금 오전 납품', 'A'),
('V-002', '강원고추가루',   'VENDOR',   '이고추', '033-555-2002', '주1회 화요일',     'A'),
('V-003', '영월젓갈유통',   'VENDOR',   '박젓갈', '033-777-3003', '주2회 월목',       'B'),
('V-004', '정선소금',       'VENDOR',   '최소금', '033-888-4004', '월1회',            'B'),
('V-005', '대관령마늘생강', 'VENDOR',   '한마늘', '033-999-5005', '주1회 수요일',     'A');

-- 납품처 (고객사)
INSERT INTO partners (partner_code, partner_name, partner_type, contact_name, contact_phone, delivery_terms, payment_terms, grade) VALUES
('C-001', '이마트 강릉점',   'CUSTOMER', '정바이어', '010-1111-0001', '월수금 오전 7시', '익월 말일', 'A'),
('C-002', '롯데마트 원주점', 'CUSTOMER', '김바이어', '010-2222-0002', '화목 오전 8시',   '익월 15일', 'A'),
('C-003', '로컬푸드 평창',   'CUSTOMER', '이로컬',   '010-3333-0003', '매일 오전 6시',   '당월 말일', 'B'),
('C-004', '평창군청 급식',   'CUSTOMER', '박영양사', '033-330-0004', '월화수목금 납품', '분기별',   'A'),
('C-005', '강원도청 구내',   'CUSTOMER', '최영양사', '033-249-0005', '주3회',           '익월 말일', 'B');
```

#### 설비 마스터

```sql
INSERT INTO equipment (equip_code, equip_name, process_step, capacity, location, install_date, next_pm_date, status, sensor_tags) VALUES
('EQ-001', '절임조 1호',     'SALTING',    2000, '1공장 절임실A', '2022-03-01', '2026-06-01', 'IDLE',
  '{"tags": ["temp","salinity","weight"]}'),
('EQ-002', '절임조 2호',     'SALTING',    2000, '1공장 절임실A', '2022-03-01', '2026-06-01', 'IDLE',
  '{"tags": ["temp","salinity","weight"]}'),
('EQ-003', '양념믹서 1호',   'SEASONING',  500,  '1공장 양념실B', '2021-06-15', '2026-05-15', 'IDLE',
  '{"tags": ["temp","motor_rpm","weight"]}'),
('EQ-004', '포장기 1호',     'PACKING',    300,  '1공장 포장실C', '2023-01-10', '2026-07-10', 'IDLE',
  '{"tags": ["speed","temp","vibration"]}'),
('EQ-005', '냉장숙성고 1호', 'FERMENT',    5000, '1공장 숙성실D', '2020-09-01', '2026-09-01', 'RUNNING',
  '{"tags": ["temp","humidity","ph"]}'),
('EQ-006', '냉장창고 A',     'STORAGE',    20000,'제품창고A',      '2019-03-01', '2026-12-01', 'RUNNING',
  '{"tags": ["temp","humidity","door_open"]}');
```

### 7.2 샘플 데이터 시나리오 (평창꽃순이김치 기준)

#### 시나리오: 2026-04-24 일일 운영 흐름

```
[06:00] 원자재 입고
  - 평창농협 → 배추 500kg, 절임배추 200kg 입고
  - 입고번호: RCV-20260424-001
  - 입고검사 → pH 정상, 신선도 합격

[07:00] 일일 생산계획 시작
  - 계획: 포기김치 5kg × 200박스 (plan_id: PP-20260424-001)
  - 설비: 절임조1호(EQ-001) → 양념믹서1호(EQ-003) → 포장기1호(EQ-004)
  - 교대: 주간(DAY)

[08:00] 절임 공정 (EQ-001 가동)
  - 배추 300kg + 소금 15kg 투입
  - InfluxDB 기록: temp=18.5℃, salinity=2.1%, weight=315.0kg
  - 절임시간: 6시간 예정

[14:00] 양념 공정 (EQ-003 가동)
  - 절임배추 + 고추가루 양념 혼합
  - InfluxDB 기록: temp=12.0℃, motor_rpm=45, weight=380.0kg

[16:00] AI 이상 감지
  - anomaly_log 등록: 양념믹서1호 온도 이상
  - measured_value=25.5℃, threshold=20.0℃, severity=HIGH
  - WebSocket 이벤트 발행 → 담당자 즉시 알림

[17:00] 포장 공정 (EQ-004 가동)
  - 포기김치 5kg 박스포장
  - 생산실적: produced_qty=185박스 (계획 200박스 대비 92.5%)
  - 공정 파라미터: {"salinity_pct": 2.1, "seasoning_ratio": 15.5, "initial_ph": 5.8}

[18:00] 출하 검사 (출하검사)
  - 이마트 강릉점 납품분 검사
  - 검사항목: 중량, 색도, pH, 염도, 대장균
  - 결과: PASS → 출하 확정

[18:30] 출하 출발
  - 출하번호: SHP-20260424-001
  - 납품처: 이마트 강릉점 (C-001)
  - 포기김치 5kg × 100박스
  - 차량번호: 강원 1234

[19:00] 재고 현황 업데이트 (Redis 캐시)
  - FG-002 (포기김치 5kg) 잔고: 85박스
  - 최소재고 미달 없음
```

---

## 8. Success Criteria

### 8.1 Definition of Done

- [ ] 전체 테이블 DDL 작성 및 PostgreSQL 16 적용 확인
- [ ] FK 제약조건 및 인덱스 생성 완료
- [ ] API 엔드포인트 전체 구현 및 Swagger 문서화
- [ ] InfluxDB Measurement 스키마 정의 및 수집 테스트
- [ ] Redis 캐싱 레이어 구현 및 TTL 검증
- [ ] WebSocket 서버 구현 및 이벤트 발행 테스트
- [ ] 초기 마스터 데이터 시드 스크립트 작성
- [ ] 샘플 데이터 시나리오 기반 E2E 테스트

### 8.2 Quality Criteria

- [ ] API 응답시간 P95 < 200ms
- [ ] 재고 조회 캐시 히트율 > 80%
- [ ] WebSocket 이벤트 지연 < 1초
- [ ] DB 인덱스 커버리지 (주요 쿼리 100%)
- [ ] 단위 테스트 커버리지 > 70%

---

## 9. Risks and Mitigation

| 리스크 | 영향도 | 발생가능성 | 대응방안 |
|--------|--------|------------|----------|
| 센서 데이터 누락 (네트워크 단절) | High | Medium | InfluxDB 로컬 버퍼링 + 재전송 메커니즘 |
| 재고 동시성 오류 (다중 사용자) | High | Medium | PostgreSQL SELECT FOR UPDATE, 낙관적 락 |
| InfluxDB 디스크 용량 초과 | Medium | Low | 보존 정책 자동 삭제 + 모니터링 알림 |
| Redis 캐시 스탬피드 | Medium | Low | Cache stampede 방지 (뮤텍스 잠금) |
| HACCP 검사 기록 누락 | Critical | Low | 필수 필드 NOT NULL, 트랜잭션 처리 |

---

## 10. Architecture Considerations

### 10.1 Project Level Selection

| Level | 특징 | 추천 대상 | 선택 |
|-------|------|-----------|:----:|
| **Starter** | 단순 구조 | 정적 사이트 | ☐ |
| **Dynamic** | 기능별 모듈, BaaS 연동 | 웹앱 MVP | ☐ |
| **Enterprise** | 엄격한 계층 분리, DI | 고트래픽, 복잡 아키텍처 | ☑ |

**선택: Enterprise** — HACCP 규정 준수, 다중 DB(PG+Redis+InfluxDB) 연동, AI 모듈 분리 필요

### 10.2 Key Architectural Decisions

| 결정 항목 | 옵션 | 선택 | 이유 |
|-----------|------|------|------|
| Backend Framework | FastAPI / Django / Spring | FastAPI (Python) | AI/ML 라이브러리 연동 용이 |
| ORM | SQLAlchemy / Tortoise / psycopg3 | SQLAlchemy 2.0 | 성숙도, Alembic 마이그레이션 |
| 시계열 Client | influxdb-client-python | influxdb-client-python | 공식 지원 |
| Cache Client | redis-py / aioredis | redis-py (async) | FastAPI async 지원 |
| WebSocket | FastAPI WebSocket / Socket.io | FastAPI WebSocket | 의존성 최소화 |
| Migration | Alembic | Alembic | SQLAlchemy 공식 도구 |

---

## 11. Convention Prerequisites

### 11.1 Environment Variables Needed

| 변수명 | 용도 | 범위 |
|--------|------|------|
| DATABASE_URL | PostgreSQL 연결 | Server |
| REDIS_URL | Redis 연결 | Server |
| INFLUXDB_URL | InfluxDB 연결 | Server |
| INFLUXDB_TOKEN | InfluxDB 인증 | Server |
| INFLUXDB_ORG | InfluxDB 조직 | Server |
| INFLUXDB_BUCKET | InfluxDB 버킷 | Server |
| JWT_SECRET | API 인증 | Server |
| CORS_ORIGINS | CORS 허용 도메인 | Server |

---

## 12. Next Steps

1. [ ] Design 문서 작성 (`data-model-api.design.md`) — CTO 검토 후 진행
2. [ ] PostgreSQL DDL 스크립트 작성 및 검증
3. [ ] FastAPI 프로젝트 초기 구조 생성
4. [ ] InfluxDB 버킷 및 보존 정책 설정
5. [ ] Redis 캐싱 레이어 구현
6. [ ] 초기 데이터 시드 스크립트 (`seed_master_data.sql`)

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1 | 2026-04-24 | Initial draft — 핵심 데이터 모델, API, 실시간 데이터, 초기 데이터 정의 | PM Agent |
