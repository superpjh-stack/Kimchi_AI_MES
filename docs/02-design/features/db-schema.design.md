# 꽃순이김치 AI MES - DB 스키마 상세 설계

- 버전: v1.0
- 작성일: 2026-04-24
- 대상 DB: PostgreSQL 16
- 인코딩: UTF8

---

## 0. 실행 방법 (로컬 PostgreSQL 16)

```bash
# DB 생성
psql -U postgres -c "CREATE DATABASE kkotsuni_mes ENCODING 'UTF8';"

# V1: 스키마 초기화 (테이블, 함수, 트리거, 뷰 생성)
psql -U postgres -d kkotsuni_mes -f database/migrations/V1__init_schema.sql

# V2: 기준 마스터 데이터 입력
psql -U postgres -d kkotsuni_mes -f database/migrations/V2__seed_master_data.sql

# 실행 결과 확인
psql -U postgres -d kkotsuni_mes -c "\dt"
psql -U postgres -d kkotsuni_mes -c "SELECT COUNT(*) FROM items;"
```

**주의사항**:
- PostgreSQL 16 이상 필요 (GENERATED ALWAYS AS STORED, 파티셔닝 기능)
- 실행 전 `psql --version`으로 버전 확인
- 관리자 계정 초기 비밀번호(`Admin1234!`)는 최초 로그인 후 반드시 변경
- audit_logs 및 inventory_transactions 파티션은 월별 추가 필요 (V1에 2026년 4~12월 기본 포함)

---

## 1. 전체 테이블 목록 (14개)

| # | 테이블명 | 분류 | 설명 |
|---|----------|------|------|
| 1 | `users` | 기준정보 | 사용자 계정 및 역할 |
| 2 | `items` | 기준정보 | 품목 마스터 (원자재/부자재/완제품) |
| 3 | `partners` | 기준정보 | 거래처 (구매처/납품처) |
| 4 | `equipment` | 기준정보 | 설비 마스터 |
| 5 | `bom` | 기준정보 | 자재명세서 (BOM) |
| 6 | `quality_standards` | 품질 | 품목별 품질 기준값 |
| 7 | `receiving` | 구매/입고 | 입고 헤더 |
| 8 | `receiving_items` | 구매/입고 | 입고 라인 |
| 9 | `inspection` | 품질 | 검사 이력 (입고/공정/출하) |
| 10 | `inventory` | 재고 | 재고 현황 (LOT별 실시간) |
| 11 | `inventory_transactions` | 재고 | 재고 이동 이력 |
| 12 | `production_plan` | 생산 | 생산 계획 |
| 13 | `production_result` | 생산 | 생산 실적 |
| 14 | `shipment` | 출하 | 출하 헤더 |
| 15 | `shipment_items` | 출하 | 출하 라인 |
| 16 | `anomaly_log` | AI | AI 이상 감지 로그 |
| 17 | `audit_logs` | 시스템 | 감사 추적 로그 (HACCP 3년) |

---

## 2. ERD 텍스트 다이어그램

```
[users]
  |-- (created_by) --> 모든 테이블
  |-- (user_id) --> [audit_logs].user_id
  |-- (user_id) --> [inspection].inspector_id
  |-- (user_id) --> [receiving].received_by
  |-- (user_id) --> [production_result].operator_id

[items]
  |-- (item_id) --> [bom].parent_item_id       (완제품)
  |-- (item_id) --> [bom].child_item_id        (원자재)
  |-- (item_id) --> [quality_standards].item_id
  |-- (item_id) --> [receiving_items].item_id
  |-- (item_id) --> [inventory].item_id
  |-- (item_id) --> [production_plan].item_id
  |-- (item_id) --> [production_result].item_id
  |-- (item_id) --> [shipment_items].item_id

[partners]
  |-- (partner_id) --> [receiving].partner_id  (구매처)
  |-- (partner_id) --> [shipment].partner_id   (납품처)

[equipment]
  |-- (equipment_id) --> [production_result].equipment_id
  |-- (equipment_id) --> [anomaly_log].equipment_id
  |-- (equipment_id) --> [inspection].equipment_id

[bom]
  parent_item_id (FK -> items) + child_item_id (FK -> items)
  = 완제품-원자재 N:M 분해

[quality_standards]
  item_id (FK -> items) + inspection_type = 품목별 검사 기준

[receiving] 1 --< [receiving_items]
  receiving_items.item_id --> items
  receiving_items.receiving_id --> receiving

[inspection]
  ref_id -> receiving_items.id (입고검사)
          -> production_result.id (공정검사)
          -> shipment_items.id (출하검사)

[inventory] 1:1 [lot]
  inventory.item_id --> items
  (lot_no 컬럼으로 LOT 추적)

[inventory_transactions] (파티셔닝: created_at 월별)
  lot_no, item_id, tx_type, qty_change

[production_plan] 1 --< [production_result]
  production_result.equipment_id --> equipment
  production_result.operator_id  --> users

[shipment] 1 --< [shipment_items]
  shipment.partner_id --> partners
  shipment_items.item_id --> items
  shipment_items.lot_no (재고 LOT 참조)

[anomaly_log]
  equipment_id --> equipment
  item_id      --> items (선택)

[audit_logs] (파티셔닝: created_at 월별, 3년 보존)
  user_id --> users
  table_name + record_id = 변경 대상 식별
```

---

## 3. 테이블 상세 설계

### 3.1 users (사용자 계정)

**목적**: 시스템 접근 사용자 관리. HACCP 요건에 따라 작업자 ID 추적 필수.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| user_id | BIGSERIAL | PK | 사용자 식별자 |
| username | VARCHAR(50) | UNIQUE NOT NULL | 로그인 ID (이메일 형식 권장) |
| password_hash | VARCHAR(255) | NOT NULL | bcrypt 해시 (cost=12) |
| full_name | VARCHAR(100) | NOT NULL | 실명 (HACCP 서명용) |
| role | user_role_enum | NOT NULL | EXECUTIVE/MANAGER/QUALITY_MANAGER/OPERATOR |
| employee_no | VARCHAR(20) | | 사원번호 |
| department | VARCHAR(50) | | 소속 부서 |
| phone | VARCHAR(20) | | 비상연락처 |
| haccp_trained | BOOLEAN | DEFAULT FALSE | HACCP 교육 이수 여부 |
| haccp_train_dt | DATE | | 최근 HACCP 교육일 |
| last_login_at | TIMESTAMP | | 마지막 로그인 시각 |
| login_fail_cnt | INTEGER | DEFAULT 0 | 연속 로그인 실패 횟수 |
| is_locked | BOOLEAN | DEFAULT FALSE | 계정 잠금 여부 (5회 실패 시) |
| is_active | BOOLEAN | DEFAULT TRUE | 재직 여부 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

**역할 권한 매트릭스**:
- EXECUTIVE: 전체 조회, 승인
- MANAGER: 생산/입출고/검사 전체 권한
- QUALITY_MANAGER: 검사, 품질기준 관리
- OPERATOR: 담당 공정 입력만

---

### 3.2 items (품목 마스터)

**목적**: 원자재·부자재·완제품 통합 관리. 품목 코드 기반 LOT 번호 자동채번.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| item_id | BIGSERIAL | PK | 품목 식별자 |
| item_code | VARCHAR(20) | UNIQUE NOT NULL | 품목 코드 (예: BAE, MU, PKK-2K) |
| item_name | VARCHAR(100) | NOT NULL | 품목명 |
| item_type | item_type_enum | NOT NULL | RAW_MATERIAL/SUB_MATERIAL/FINISHED |
| category | VARCHAR(50) | | 세부 분류 (배추류/양념류/포장재 등) |
| unit | VARCHAR(10) | DEFAULT 'kg' | 기본 단위 |
| unit_weight_g | NUMERIC(10,2) | | 단위 중량(g) - 완제품 규격 |
| shelf_life_days | INTEGER | | 유통기한(일) - 완제품만 |
| storage_temp_min | NUMERIC(4,1) | | 보관 온도 하한(°C) |
| storage_temp_max | NUMERIC(4,1) | | 보관 온도 상한(°C) |
| min_stock_qty | NUMERIC(10,3) | DEFAULT 0 | 최소 재고 경보 기준 |
| origin | VARCHAR(100) | | 원산지 (입고 기본값) |
| description | TEXT | | 품목 설명 |
| is_active | BOOLEAN | DEFAULT TRUE | 사용 여부 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |
| created_by | BIGINT | FK -> users | 등록자 |

**완제품 유통기한 기준**:

| 품목명 | shelf_life_days |
|--------|----------------|
| 포기김치 | 180 |
| 깍두기 | 90 |
| 총각김치 | 120 |
| 나박김치 | 60 |
| 동치미 | 90 |

---

### 3.3 partners (거래처)

**목적**: 구매처(VENDOR)와 납품처(CUSTOMER) 통합 관리. HACCP 인증 추적.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| partner_id | BIGSERIAL | PK | 거래처 식별자 |
| partner_code | VARCHAR(20) | UNIQUE NOT NULL | 거래처 코드 |
| partner_name | VARCHAR(100) | NOT NULL | 거래처명 |
| partner_type | partner_type_enum | NOT NULL | VENDOR/CUSTOMER/BOTH |
| business_no | VARCHAR(20) | | 사업자번호 |
| ceo_name | VARCHAR(50) | | 대표자명 |
| contact_person | VARCHAR(50) | | 담당자명 |
| phone | VARCHAR(20) | | 연락처 |
| email | VARCHAR(100) | | 이메일 |
| address | VARCHAR(255) | | 주소 |
| supply_items | TEXT | | 주요 공급 품목 |
| payment_terms | VARCHAR(100) | | 결제 조건 |
| haccp_cert_yn | BOOLEAN | DEFAULT FALSE | HACCP 인증 여부 |
| haccp_cert_no | VARCHAR(50) | | HACCP 인증번호 |
| haccp_expire_dt | DATE | | HACCP 인증 만료일 |
| rating | VARCHAR(1) | DEFAULT 'B' | 거래처 등급 (A~D) |
| memo | TEXT | | 비고 |
| is_active | BOOLEAN | DEFAULT TRUE | 거래 여부 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

---

### 3.4 equipment (설비 마스터)

**목적**: 절임/양념/발효/포장/저장 설비 이력 관리. AI 이상감지 센서 연동 기준.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| equipment_id | BIGSERIAL | PK | 설비 식별자 |
| equipment_code | VARCHAR(20) | UNIQUE NOT NULL | 설비 코드 |
| equipment_name | VARCHAR(100) | NOT NULL | 설비명 |
| equipment_type | equip_type_enum | NOT NULL | SALTING/SEASONING/FERMENT/PACKING/STORAGE |
| location | VARCHAR(100) | | 설치 위치 |
| manufacturer | VARCHAR(100) | | 제조사 |
| model_no | VARCHAR(100) | | 모델번호 |
| serial_no | VARCHAR(100) | | 시리얼번호 |
| install_date | DATE | | 설치일 |
| warranty_expire | DATE | | 보증 만료일 |
| sensor_id | VARCHAR(50) | | IoT 센서 ID (온도/염도 연동) |
| sensor_tags | JSONB | | 센서 태그 메타데이터 |
| next_inspect_dt | DATE | | 다음 점검 예정일 |
| inspect_cycle_days | INTEGER | | 점검 주기(일) |
| status | equip_status_enum | DEFAULT 'NORMAL' | NORMAL/FAULT/MAINTENANCE/IDLE |
| memo | TEXT | | 비고 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

**sensor_tags JSONB 예시**:
```json
{
  "iot_device_id": "SALT-TANK-01",
  "protocol": "MQTT",
  "topic": "mes/equipment/ST-001",
  "metrics": ["temperature_c", "salinity_pct", "humidity_pct"],
  "poll_interval_sec": 60,
  "alert_thresholds": {
    "temperature_c": { "min": 0, "max": 10 },
    "salinity_pct": { "min": 1.5, "max": 4.0 }
  }
}
```

---

### 3.5 bom (자재명세서)

**목적**: 완제품 1단위 생산에 필요한 원자재/부자재 소요량 정의. 생산계획 시 자재 소요량 산출 기준.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| bom_id | BIGSERIAL | PK | BOM 식별자 |
| parent_item_id | BIGINT | FK -> items NOT NULL | 완제품 item_id |
| child_item_id | BIGINT | FK -> items NOT NULL | 원/부자재 item_id |
| quantity | NUMERIC(10,4) | NOT NULL | 소요량 (완제품 1 unit 기준) |
| unit | VARCHAR(10) | NOT NULL | 소요량 단위 |
| loss_rate_pct | NUMERIC(5,2) | DEFAULT 0 | 공정 손실율(%) |
| effective_from | DATE | NOT NULL | 적용 시작일 |
| effective_to | DATE | | 적용 종료일 (NULL = 현재 유효) |
| memo | TEXT | | 비고 |
| is_active | BOOLEAN | DEFAULT TRUE | 사용 여부 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |
| created_by | BIGINT | FK -> users | 등록자 |

**제약**: UNIQUE(parent_item_id, child_item_id, effective_from)
**비고**: loss_rate_pct를 고려한 실 투입량 = quantity * (1 + loss_rate_pct/100)

---

### 3.6 quality_standards (품질 기준값)

**목적**: 품목별·검사유형별 합격/경고 기준 관리. 검사 결과 자동 판정의 기준 테이블.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| std_id | BIGSERIAL | PK | 기준 식별자 |
| item_id | BIGINT | FK -> items NOT NULL | 품목 |
| inspection_type | inspect_type_enum | NOT NULL | INCOMING/PROCESS/OUTGOING |
| check_item | VARCHAR(100) | NOT NULL | 검사 항목명 (salinity, pH, coliform 등) |
| unit | VARCHAR(20) | | 단위 (%, pH, CFU/g) |
| min_value | NUMERIC(10,4) | | 합격 하한값 |
| max_value | NUMERIC(10,4) | | 합격 상한값 |
| warning_min | NUMERIC(10,4) | | 경고 하한값 |
| warning_max | NUMERIC(10,4) | | 경고 상한값 |
| is_ccp | BOOLEAN | DEFAULT FALSE | HACCP CCP 항목 여부 |
| ccp_no | VARCHAR(20) | | CCP 번호 (예: CCP-1, CCP-2) |
| correction_action | TEXT | | 기준 이탈 시 시정조치 |
| effective_from | DATE | NOT NULL | 적용 시작일 |
| effective_to | DATE | | 적용 종료일 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |
| created_by | BIGINT | FK -> users | 등록자 |

**김치 HACCP CCP 기준값 예시**:

| 검사항목 | inspection_type | min | max | is_ccp | ccp_no |
|----------|----------------|-----|-----|--------|--------|
| salinity_pct | PROCESS | 1.5 | 3.0 | TRUE | CCP-1 |
| pH | OUTGOING | 4.0 | 5.5 | TRUE | CCP-2 |
| temperature_c | PROCESS | 0 | 10 | TRUE | CCP-3 |
| coliform | OUTGOING | 0 | 10 | TRUE | CCP-4 |

---

### 3.7 receiving (입고 헤더)

**목적**: 원자재/부자재 입고 건별 관리. LOT 번호 자동 발번 트리거.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| receiving_id | BIGSERIAL | PK | 입고 식별자 |
| receiving_no | VARCHAR(30) | UNIQUE NOT NULL | 입고 번호 (자동생성: RC-YYYYMMDD-NNN) |
| partner_id | BIGINT | FK -> partners NOT NULL | 거래처(구매처) |
| receiving_date | DATE | NOT NULL | 입고일 |
| vehicle_no | VARCHAR(20) | | 차량번호 |
| driver_name | VARCHAR(50) | | 운전자명 |
| status | recv_status_enum | DEFAULT 'DRAFT' | DRAFT/INSPECTING/COMPLETED/REJECTED |
| memo | TEXT | | 비고 |
| received_by | BIGINT | FK -> users NOT NULL | 입고 담당자 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

---

### 3.8 receiving_items (입고 라인)

**목적**: 입고 건별 품목별 수량 및 LOT 정보.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| recv_item_id | BIGSERIAL | PK | 라인 식별자 |
| receiving_id | BIGINT | FK -> receiving NOT NULL | 입고 헤더 |
| item_id | BIGINT | FK -> items NOT NULL | 품목 |
| lot_no | VARCHAR(30) | NOT NULL | LOT 번호 (KK-YYYYMMDD-{품목코드}-NNN) |
| quantity | NUMERIC(10,3) | NOT NULL | 입고 수량 |
| unit | VARCHAR(10) | NOT NULL | 단위 |
| unit_price | NUMERIC(15,2) | | 단가 |
| total_amount | NUMERIC(15,2) | | 금액 |
| origin | VARCHAR(100) | | 원산지 |
| manufacture_dt | DATE | | 제조일 |
| expiry_date | DATE | | 유통기한 |
| memo | TEXT | | 비고 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

**LOT 번호 체계**: `KK-YYYYMMDD-{품목코드}-{NNN}`
- 예: `KK-20260424-BAE-001` (2026년 4월 24일 배추 첫 번째 LOT)
- 예: `KK-20260424-PKK-2K-001` (포기김치 2kg 첫 번째 LOT)

---

### 3.9 inspection (검사 이력)

**목적**: 입고/공정/출하 검사 통합 관리. HACCP 필수 기록 테이블. haccp_items JSONB로 유연한 검사항목 저장.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| inspection_id | BIGSERIAL | PK | 검사 식별자 |
| inspection_no | VARCHAR(30) | UNIQUE NOT NULL | 검사 번호 (INS-YYYYMMDD-NNN) |
| inspection_type | inspect_type_enum | NOT NULL | INCOMING/PROCESS/OUTGOING |
| ref_table | VARCHAR(50) | | 참조 테이블명 |
| ref_id | BIGINT | | 참조 ID (receiving_items/production_result/shipment_items) |
| item_id | BIGINT | FK -> items | 검사 품목 |
| lot_no | VARCHAR(30) | NOT NULL | 검사 LOT |
| inspect_date | TIMESTAMP | NOT NULL | 검사 일시 |
| inspector_id | BIGINT | FK -> users NOT NULL | 검사자 |
| equipment_id | BIGINT | FK -> equipment | 사용 설비 |
| haccp_items | JSONB | NOT NULL | HACCP 검사 항목별 측정값 (아래 스펙 참조) |
| overall_result | inspect_result_enum | NOT NULL | PASS/FAIL/CONDITIONAL |
| fail_reason | TEXT | | 불합격 사유 |
| correction_action | TEXT | | 시정 조치 내용 |
| photo_urls | JSONB | | 검사 사진 URL 배열 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

**haccp_items JSONB 스펙**:
```json
{
  "version": "1.0",
  "checked_at": "2026-04-24T09:30:00",
  "items": [
    {
      "check_item": "salinity_pct",
      "unit": "%",
      "std_id": 1,
      "is_ccp": true,
      "ccp_no": "CCP-1",
      "measured_value": 2.3,
      "min_limit": 1.5,
      "max_limit": 3.0,
      "result": "PASS",
      "memo": ""
    },
    {
      "check_item": "pH",
      "unit": "pH",
      "std_id": 2,
      "is_ccp": true,
      "ccp_no": "CCP-2",
      "measured_value": 4.8,
      "min_limit": 4.0,
      "max_limit": 5.5,
      "result": "PASS",
      "memo": ""
    },
    {
      "check_item": "temperature_c",
      "unit": "°C",
      "std_id": 3,
      "is_ccp": true,
      "ccp_no": "CCP-3",
      "measured_value": 4.2,
      "min_limit": 0,
      "max_limit": 10,
      "result": "PASS",
      "memo": ""
    },
    {
      "check_item": "coliform",
      "unit": "CFU/g",
      "std_id": 4,
      "is_ccp": true,
      "ccp_no": "CCP-4",
      "measured_value": 0,
      "min_limit": 0,
      "max_limit": 10,
      "result": "PASS",
      "memo": ""
    },
    {
      "check_item": "moisture_pct",
      "unit": "%",
      "std_id": 5,
      "is_ccp": false,
      "measured_value": 88.5,
      "max_limit": 90.0,
      "result": "PASS",
      "memo": ""
    }
  ]
}
```

---

### 3.10 inventory (재고 현황)

**목적**: LOT별 실시간 재고 수량 관리. available_qty는 Computed Column으로 자동 산출.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| inventory_id | BIGSERIAL | PK | 재고 식별자 |
| lot_no | VARCHAR(30) | NOT NULL | LOT 번호 |
| item_id | BIGINT | FK -> items NOT NULL | 품목 |
| location_code | VARCHAR(50) | | 보관 위치 코드 |
| quantity | NUMERIC(10,3) | NOT NULL DEFAULT 0 | 현재고 |
| reserved_qty | NUMERIC(10,3) | NOT NULL DEFAULT 0 | 출하 예약 수량 |
| available_qty | NUMERIC(10,3) | GENERATED | 가용 재고 = quantity - reserved_qty |
| unit | VARCHAR(10) | NOT NULL | 단위 |
| manufacture_dt | DATE | | 제조일 |
| expiry_date | DATE | | 유통기한 |
| avg_unit_cost | NUMERIC(15,4) | | 평균단가 (이동평균) |
| status | inv_status_enum | DEFAULT 'NORMAL' | NORMAL/RESERVED/HOLD/EXPIRED |
| last_move_dt | TIMESTAMP | | 최종 입출고 일시 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

**제약**: UNIQUE(lot_no, location_code)

---

### 3.11 inventory_transactions (재고 이동 이력)

**목적**: 모든 재고 변동의 불변 이력. 파티셔닝으로 대용량 처리.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| tx_id | BIGSERIAL | PK | 이력 식별자 |
| tx_no | VARCHAR(30) | UNIQUE NOT NULL | 이력 번호 |
| lot_no | VARCHAR(30) | NOT NULL | LOT 번호 |
| item_id | BIGINT | FK -> items NOT NULL | 품목 |
| tx_type | inv_tx_type_enum | NOT NULL | IN/OUT/ADJUST/MOVE/RESERVE/RELEASE/EXPIRED |
| ref_table | VARCHAR(50) | | 참조 테이블 (receiving/shipment 등) |
| ref_id | BIGINT | | 참조 ID |
| from_location | VARCHAR(50) | | 이동 전 위치 |
| to_location | VARCHAR(50) | | 이동 후 위치 |
| qty_before | NUMERIC(10,3) | | 변동 전 수량 |
| qty_change | NUMERIC(10,3) | NOT NULL | 변동량 (음수=출고) |
| qty_after | NUMERIC(10,3) | | 변동 후 수량 |
| unit | VARCHAR(10) | NOT NULL | 단위 |
| unit_cost | NUMERIC(15,4) | | 단가 |
| reason | VARCHAR(255) | | 사유 |
| worker_id | BIGINT | FK -> users | 처리자 |
| tx_dt | TIMESTAMP | NOT NULL DEFAULT NOW() | 처리 일시 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |

**파티셔닝 전략**: RANGE 파티셔닝 by created_at (월별)
- 예: inventory_transactions_2026_04, inventory_transactions_2026_05
- 자동 파티션 생성: pg_partman 또는 DDL 스케줄러

---

### 3.12 production_plan (생산 계획)

**목적**: 일별/주별 생산 계획. BOM 기반 자재 소요량 산출 기준.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| plan_id | BIGSERIAL | PK | 계획 식별자 |
| plan_no | VARCHAR(30) | UNIQUE NOT NULL | 계획 번호 (PP-YYYYMMDD-NNN) |
| plan_type | plan_type_enum | NOT NULL | DAILY/WEEKLY |
| item_id | BIGINT | FK -> items NOT NULL | 생산 품목 (완제품) |
| plan_date | DATE | NOT NULL | 계획일 (DAILY) |
| plan_week_start | DATE | | 주 시작일 (WEEKLY) |
| planned_qty | NUMERIC(10,3) | NOT NULL | 계획 수량 |
| unit | VARCHAR(10) | NOT NULL | 단위 |
| equipment_id | BIGINT | FK -> equipment | 투입 설비 |
| planned_by | BIGINT | FK -> users | 계획 수립자 |
| status | plan_status_enum | DEFAULT 'DRAFT' | DRAFT/CONFIRMED/IN_PROGRESS/COMPLETED/CANCELLED |
| memo | TEXT | | 비고 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

---

### 3.13 production_result (생산 실적)

**목적**: 실제 생산 공정 결과 기록. JSONB process_params로 발효 공정 파라미터 저장. 달성률/불량률 자동 산출.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| result_id | BIGSERIAL | PK | 실적 식별자 |
| result_no | VARCHAR(30) | UNIQUE NOT NULL | 실적 번호 (PR-YYYYMMDD-NNN) |
| plan_id | BIGINT | FK -> production_plan | 연결 생산계획 |
| item_id | BIGINT | FK -> items NOT NULL | 생산 품목 |
| lot_no | VARCHAR(30) | NOT NULL | 생산 LOT 번호 |
| equipment_id | BIGINT | FK -> equipment | 사용 설비 |
| operator_id | BIGINT | FK -> users NOT NULL | 작업자 |
| start_dt | TIMESTAMP | NOT NULL | 작업 시작 |
| end_dt | TIMESTAMP | | 작업 종료 |
| planned_qty | NUMERIC(10,3) | | 계획 수량 |
| actual_qty | NUMERIC(10,3) | NOT NULL | 실적 수량 |
| defect_qty | NUMERIC(10,3) | DEFAULT 0 | 불량 수량 |
| achievement_rate | NUMERIC(5,2) | GENERATED | 달성률(%) = actual_qty/planned_qty*100 |
| defect_rate | NUMERIC(5,2) | GENERATED | 불량률(%) = defect_qty/actual_qty*100 |
| unit | VARCHAR(10) | NOT NULL | 단위 |
| process_params | JSONB | | 발효 공정 파라미터 (아래 스펙 참조) |
| memo | TEXT | | 비고 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

**process_params JSONB 스펙 (발효 공정)**:
```json
{
  "process_type": "FERMENTATION",
  "salinity_pct": 2.3,
  "seasoning_ratio": 0.15,
  "ferment_temp_c": 4.0,
  "ferment_hours": 48,
  "initial_ph": 6.2,
  "final_ph": 4.8,
  "salting_duration_hours": 8,
  "salt_input_kg": 45.0,
  "cabbage_input_kg": 200.0,
  "seasoning_input_kg": 30.0,
  "yield_rate_pct": 85.5,
  "ambient_temp_c": 8.0,
  "humidity_pct": 72.0,
  "notes": "절임 후 세척 2회 실시"
}
```

---

### 3.14 shipment (출하 헤더)

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| shipment_id | BIGSERIAL | PK | 출하 식별자 |
| shipment_no | VARCHAR(30) | UNIQUE NOT NULL | 출하 번호 (SH-YYYYMMDD-NNN) |
| partner_id | BIGINT | FK -> partners NOT NULL | 납품처 |
| shipment_date | DATE | NOT NULL | 출하일 |
| vehicle_no | VARCHAR(20) | | 차량번호 |
| driver_name | VARCHAR(50) | | 운전자명 |
| delivery_addr | VARCHAR(255) | | 납품 주소 |
| delivery_temp_c | NUMERIC(5,2) | | 배송 온도(°C) |
| total_amount | NUMERIC(15,2) | | 총 금액 |
| status | ship_status_enum | DEFAULT 'PLANNED' | PLANNED/CONFIRMED/SHIPPED/DELIVERED/CANCELLED |
| shipped_by | BIGINT | FK -> users | 출하 담당자 |
| memo | TEXT | | 비고 |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

---

### 3.15 shipment_items (출하 라인)

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| ship_item_id | BIGSERIAL | PK | 라인 식별자 |
| shipment_id | BIGINT | FK -> shipment NOT NULL | 출하 헤더 |
| item_id | BIGINT | FK -> items NOT NULL | 출하 품목 |
| lot_no | VARCHAR(30) | NOT NULL | 출하 LOT |
| quantity | NUMERIC(10,3) | NOT NULL | 출하 수량 |
| unit | VARCHAR(10) | NOT NULL | 단위 |
| unit_price | NUMERIC(15,2) | | 단가 |
| total_amount | NUMERIC(15,2) | | 금액 |
| expiry_date | DATE | | 유통기한 |
| memo | TEXT | | 비고 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

---

### 3.16 anomaly_log (AI 이상 감지 로그)

**목적**: AI 모델이 감지한 공정 이상, 센서 이상, 품질 이탈 이력. 사람의 확인(acknowledged) 추적.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| anomaly_id | BIGSERIAL | PK | 이상 식별자 |
| detected_at | TIMESTAMP(3) | NOT NULL | 감지 일시 (ms 정밀도) |
| anomaly_type | anomaly_type_enum | NOT NULL | SENSOR/QUALITY/PROCESS/EQUIPMENT/HACCP |
| severity | severity_enum | NOT NULL | CRITICAL/HIGH/MEDIUM/LOW |
| equipment_id | BIGINT | FK -> equipment | 관련 설비 |
| item_id | BIGINT | FK -> items | 관련 품목 |
| lot_no | VARCHAR(30) | | 관련 LOT |
| title | VARCHAR(200) | NOT NULL | 이상 제목 |
| description | TEXT | NOT NULL | 이상 상세 내용 |
| ai_model | VARCHAR(100) | | 감지 AI 모델명 |
| confidence_score | NUMERIC(5,4) | | AI 신뢰도 (0~1) |
| sensor_data | JSONB | | 감지 당시 센서 데이터 |
| suggested_action | TEXT | | AI 권고 조치 |
| acknowledged_at | TIMESTAMP | | 확인 일시 |
| acknowledged_by | BIGINT | FK -> users | 확인자 |
| resolved_at | TIMESTAMP | | 해결 일시 |
| resolved_by | BIGINT | FK -> users | 해결자 |
| resolve_action | TEXT | | 실제 조치 내용 |
| status | anomaly_status_enum | DEFAULT 'ACTIVE' | ACTIVE/ACKNOWLEDGED/RESOLVED/IGNORED |
| is_deleted | BOOLEAN | DEFAULT FALSE | 소프트 삭제 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |
| updated_at | TIMESTAMP | NOT NULL | 수정일시 |

**sensor_data JSONB 예시**:
```json
{
  "snapshot_at": "2026-04-24T14:30:00.123",
  "readings": [
    { "metric": "temperature_c", "value": 12.8, "threshold_max": 10.0, "is_alarm": true },
    { "metric": "salinity_pct",  "value": 2.1,  "threshold_min": 1.5, "threshold_max": 3.0, "is_alarm": false },
    { "metric": "humidity_pct",  "value": 75.0, "is_alarm": false }
  ],
  "trend": "RISING",
  "duration_min": 15
}
```

---

### 3.17 audit_logs (감사 추적 로그)

**목적**: HACCP 3년 기록 보존 의무 이행. 모든 데이터 변경(INSERT/UPDATE/DELETE) 자동 기록. 파티셔닝으로 대용량 처리.

| 컬럼명 | 타입 | 제약 | 설명 |
|--------|------|------|------|
| audit_id | BIGSERIAL | PK | 감사 식별자 |
| table_name | VARCHAR(100) | NOT NULL | 변경된 테이블명 |
| record_id | BIGINT | NOT NULL | 변경된 레코드 PK |
| operation | audit_op_enum | NOT NULL | INSERT/UPDATE/DELETE |
| user_id | BIGINT | FK -> users | 작업 사용자 |
| session_id | VARCHAR(100) | | 세션 ID |
| ip_address | VARCHAR(45) | | 접속 IP |
| old_values | JSONB | | 변경 전 값 (UPDATE/DELETE) |
| new_values | JSONB | | 변경 후 값 (INSERT/UPDATE) |
| changed_fields | TEXT[] | | 변경된 컬럼 목록 |
| log_dt | TIMESTAMP(3) | NOT NULL DEFAULT NOW() | 감사 일시 |
| created_at | TIMESTAMP | NOT NULL | 등록일시 |

**파티셔닝 전략**: RANGE by created_at (월별)
- 보존 정책: 36개월(3년) 자동 보존, 이후 아카이브 또는 삭제
- 파티션 예: audit_logs_2026_04, audit_logs_2026_05

---

## 4. 인덱스 전략

### 4.1 쿼리 패턴별 인덱스

| 테이블 | 인덱스 컬럼 | 최적화 쿼리 |
|--------|------------|------------|
| items | (item_type, is_active) | 품목 유형별 조회 |
| items | (item_code) UNIQUE | 품목코드 검색 |
| receiving | (receiving_date, status) | 날짜별 입고 현황 |
| receiving_items | (lot_no) | LOT 추적 |
| receiving_items | (item_id, receiving_id) | 품목별 입고 이력 |
| inspection | (inspection_type, inspect_date) | 유형별 검사 이력 |
| inspection | (lot_no) | LOT별 검사 추적 |
| inspection | (overall_result) | 불합격 건 조회 |
| inventory | (item_id, status) | 품목별 재고 현황 |
| inventory | (expiry_date) WHERE status='NORMAL' | 유통기한 임박 알림 |
| inventory | (lot_no) | LOT 재고 조회 |
| inventory_transactions | (lot_no, tx_dt) | LOT 이동 이력 |
| inventory_transactions | (tx_type, tx_dt) | 유형별 이동 이력 |
| production_plan | (plan_date, item_id) | 일자별 계획 조회 |
| production_result | (lot_no) | LOT별 실적 |
| production_result | (start_dt, item_id) | 일자/품목별 실적 |
| shipment | (shipment_date, partner_id) | 납품처별 출하 |
| anomaly_log | (detected_at, severity) | 심각도별 이상 이력 |
| anomaly_log | (status) WHERE status='ACTIVE' | 미해결 이상 목록 |
| audit_logs | (table_name, record_id) | 레코드별 감사 이력 |
| audit_logs | (user_id, log_dt) | 사용자별 행위 이력 |

### 4.2 JSONB 인덱스 (GIN)

```sql
-- haccp_items 내 검사항목 검색
CREATE INDEX idx_inspection_haccp_gin ON inspection USING GIN (haccp_items);

-- process_params 내 파라미터 검색
CREATE INDEX idx_prodresult_params_gin ON production_result USING GIN (process_params);

-- sensor_data 내 센서값 검색
CREATE INDEX idx_anomaly_sensor_gin ON anomaly_log USING GIN (sensor_data);
```

---

## 5. 파티셔닝 전략

### 5.1 inventory_transactions 파티셔닝

```sql
-- 부모 테이블: RANGE by created_at 월별
-- 파티션 크기: 월 평균 약 30,000~50,000건 예상
-- 보존: 무기한 (재무 감사 대비)

inventory_transactions_2026_04  -- 2026-04-01 ~ 2026-04-30
inventory_transactions_2026_05  -- 2026-05-01 ~ 2026-05-31
...
```

### 5.2 audit_logs 파티셔닝

```sql
-- 부모 테이블: RANGE by created_at 월별
-- 파티션 크기: 월 평균 약 100,000~200,000건 예상 (모든 테이블 변경 추적)
-- 보존: 36개월 (HACCP 의무 3년)
-- 만료 처리: DROP PARTITION (36개월 경과 후)

audit_logs_2026_04  -- 2026-04-01 ~ 2026-04-30
audit_logs_2026_05  -- ...
```

---

## 6. ENUM 타입 정의 요약

| ENUM명 | 값 목록 |
|--------|--------|
| user_role_enum | EXECUTIVE, MANAGER, QUALITY_MANAGER, OPERATOR |
| item_type_enum | RAW_MATERIAL, SUB_MATERIAL, FINISHED |
| partner_type_enum | VENDOR, CUSTOMER, BOTH |
| equip_type_enum | SALTING, SEASONING, FERMENT, PACKING, STORAGE |
| equip_status_enum | NORMAL, FAULT, MAINTENANCE, IDLE |
| inspect_type_enum | INCOMING, PROCESS, OUTGOING |
| inspect_result_enum | PASS, FAIL, CONDITIONAL |
| recv_status_enum | DRAFT, INSPECTING, COMPLETED, REJECTED |
| inv_status_enum | NORMAL, RESERVED, HOLD, EXPIRED |
| inv_tx_type_enum | IN, OUT, ADJUST, MOVE, RESERVE, RELEASE, EXPIRED |
| plan_type_enum | DAILY, WEEKLY |
| plan_status_enum | DRAFT, CONFIRMED, IN_PROGRESS, COMPLETED, CANCELLED |
| ship_status_enum | PLANNED, CONFIRMED, SHIPPED, DELIVERED, CANCELLED |
| anomaly_type_enum | SENSOR, QUALITY, PROCESS, EQUIPMENT, HACCP |
| anomaly_status_enum | ACTIVE, ACKNOWLEDGED, RESOLVED, IGNORED |
| severity_enum | CRITICAL, HIGH, MEDIUM, LOW |
| audit_op_enum | INSERT, UPDATE, DELETE |

---

## 7. 트리거 설계

### 7.1 updated_at 자동 갱신
- 모든 테이블에 `fn_update_updated_at()` 트리거 적용
- BEFORE UPDATE 시 updated_at = CURRENT_TIMESTAMP 자동 설정

### 7.2 LOT 번호 자동채번
- `fn_generate_lot_no(item_code, recv_date)` 함수
- `KK-YYYYMMDD-{item_code}-{NNN}` 형식으로 당일 순번 자동 채번
- receiving_items INSERT 시 lot_no 자동 생성

### 7.3 audit_logs 자동 기록
- `fn_audit_log()` 트리거 함수
- inspection, production_result, receiving, shipment, inventory 테이블의 INSERT/UPDATE/DELETE 시 자동 기록
- old_values/new_values는 hstore 또는 JSONB row 캐스팅

---

## 8. 관계 제약 요약

| 관계 | 설명 |
|------|------|
| items -> bom (1:N) | 완제품 1개에 N개의 BOM 라인 |
| items -> bom (1:N) | 원자재는 N개의 BOM에 사용됨 |
| partners -> receiving (1:N) | 거래처별 다수 입고 |
| partners -> shipment (1:N) | 거래처별 다수 출하 |
| receiving -> receiving_items (1:N) | 입고 헤더당 다수 라인 |
| shipment -> shipment_items (1:N) | 출하 헤더당 다수 라인 |
| production_plan -> production_result (1:N) | 계획당 다수 실적 |
| items -> quality_standards (1:N) | 품목당 다수 검사기준 |
| lot_no | FK 아닌 비즈니스 키로 테이블 간 참조 (성능 우선) |
