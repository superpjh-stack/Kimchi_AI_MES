-- ============================================================
-- 꽃순이김치 AI MES - PostgreSQL 초기 스키마
-- Version   : V1
-- Date      : 2026-04-24
-- Target    : PostgreSQL 16
-- Encoding  : UTF8
-- ============================================================
-- 실행 전 DB 생성:
--   createdb -U postgres kkotsuni_mes
-- 실행:
--   psql -U postgres -d kkotsuni_mes -f V1__init_schema.sql
-- ============================================================

-- ============================================================
-- 공통 함수: updated_at 자동 갱신
-- ============================================================
CREATE OR REPLACE FUNCTION fn_update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ============================================================
-- ENUM 타입 정의
-- ============================================================

-- 사용자 역할
CREATE TYPE user_role_enum AS ENUM (
    'EXECUTIVE',        -- 경영진 (전체 조회, 승인)
    'MANAGER',          -- 공장장/관리자 (전체 권한)
    'QUALITY_MANAGER',  -- 품질 담당자 (검사, 품질기준)
    'OPERATOR'          -- 현장 작업자 (담당 공정 입력)
);

-- 품목 유형
CREATE TYPE item_type_enum AS ENUM (
    'RAW_MATERIAL',   -- 원자재 (배추, 무 등)
    'SUB_MATERIAL',   -- 부자재 (포장박스, PE필름 등)
    'FINISHED'        -- 완제품 (포기김치, 깍두기 등)
);

-- 거래처 유형
CREATE TYPE partner_type_enum AS ENUM (
    'VENDOR',    -- 구매처 (원자재 공급)
    'CUSTOMER',  -- 납품처 (완제품 납품)
    'BOTH'       -- 겸용
);

-- 설비 유형 (김치 제조 공정 특화)
CREATE TYPE equip_type_enum AS ENUM (
    'SALTING',    -- 절임조 (배추 절임)
    'SEASONING',  -- 양념믹서 (양념 혼합)
    'FERMENT',    -- 발효/숙성고
    'PACKING',    -- 포장기
    'STORAGE'     -- 냉장/냉동 창고
);

-- 설비 상태
CREATE TYPE equip_status_enum AS ENUM (
    'NORMAL',       -- 정상
    'FAULT',        -- 고장
    'MAINTENANCE',  -- 점검 중
    'IDLE'          -- 미가동
);

-- 검사 유형
CREATE TYPE inspect_type_enum AS ENUM (
    'INCOMING',  -- 입고 검사
    'PROCESS',   -- 공정 검사
    'OUTGOING'   -- 출하 검사
);

-- 검사 결과
CREATE TYPE inspect_result_enum AS ENUM (
    'PASS',         -- 합격
    'FAIL',         -- 불합격
    'CONDITIONAL'   -- 조건부 합격
);

-- 입고 상태
CREATE TYPE recv_status_enum AS ENUM (
    'DRAFT',       -- 임시저장
    'INSPECTING',  -- 검사 중
    'COMPLETED',   -- 입고 완료
    'REJECTED'     -- 반품
);

-- 재고 상태
CREATE TYPE inv_status_enum AS ENUM (
    'NORMAL',    -- 정상
    'RESERVED',  -- 출하 예약
    'HOLD',      -- 보류 (품질 이슈)
    'EXPIRED'    -- 유통기한 만료
);

-- 재고 이동 유형
CREATE TYPE inv_tx_type_enum AS ENUM (
    'IN',       -- 입고
    'OUT',      -- 출고
    'ADJUST',   -- 재고 조정
    'MOVE',     -- 위치 이동
    'RESERVE',  -- 출하 예약
    'RELEASE',  -- 예약 해제
    'EXPIRED'   -- 유통기한 소멸
);

-- 생산계획 유형
CREATE TYPE plan_type_enum AS ENUM (
    'DAILY',   -- 일별 계획
    'WEEKLY'   -- 주별 계획
);

-- 생산계획 상태
CREATE TYPE plan_status_enum AS ENUM (
    'DRAFT',        -- 초안
    'CONFIRMED',    -- 확정
    'IN_PROGRESS',  -- 진행 중
    'COMPLETED',    -- 완료
    'CANCELLED'     -- 취소
);

-- 출하 상태
CREATE TYPE ship_status_enum AS ENUM (
    'PLANNED',    -- 계획
    'CONFIRMED',  -- 확정
    'SHIPPED',    -- 출하 완료
    'DELIVERED',  -- 납품 완료
    'CANCELLED'   -- 취소
);

-- AI 이상 유형
CREATE TYPE anomaly_type_enum AS ENUM (
    'SENSOR',     -- 센서 이상 (온도/염도 이탈)
    'QUALITY',    -- 품질 이상 (검사 기준 초과)
    'PROCESS',    -- 공정 이상 (파라미터 이탈)
    'EQUIPMENT',  -- 설비 이상 (고장 감지)
    'HACCP'       -- HACCP CCP 이탈
);

-- AI 이상 상태
CREATE TYPE anomaly_status_enum AS ENUM (
    'ACTIVE',         -- 발생 (미확인)
    'ACKNOWLEDGED',   -- 확인됨
    'RESOLVED',       -- 해결 완료
    'IGNORED'         -- 무시 처리
);

-- 심각도
CREATE TYPE severity_enum AS ENUM (
    'CRITICAL',  -- 긴급 (생산 중단 필요)
    'HIGH',      -- 높음 (즉시 조치)
    'MEDIUM',    -- 보통 (금일 내 조치)
    'LOW'        -- 낮음 (모니터링)
);

-- 감사 로그 작업 유형
CREATE TYPE audit_op_enum AS ENUM (
    'INSERT',
    'UPDATE',
    'DELETE'
);


-- ============================================================
-- 1. users (사용자 계정)
-- ============================================================
CREATE TABLE users (
    user_id         BIGSERIAL        NOT NULL,
    username        VARCHAR(50)      NOT NULL,
    password_hash   VARCHAR(255)     NOT NULL,
    full_name       VARCHAR(100)     NOT NULL,
    role            user_role_enum   NOT NULL DEFAULT 'OPERATOR',
    employee_no     VARCHAR(20),
    department      VARCHAR(50),
    phone           VARCHAR(20),
    haccp_trained   BOOLEAN          NOT NULL DEFAULT FALSE,
    haccp_train_dt  DATE,
    last_login_at   TIMESTAMP,
    login_fail_cnt  INTEGER          NOT NULL DEFAULT 0,
    is_locked       BOOLEAN          NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN          NOT NULL DEFAULT TRUE,
    is_deleted      BOOLEAN          NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    UNIQUE (username)
);
CREATE INDEX idx_users_role      ON users (role);
CREATE INDEX idx_users_is_active ON users (is_active) WHERE is_deleted = FALSE;
COMMENT ON TABLE users IS '사용자 계정 - HACCP 기록자 추적을 위한 작업자 ID 관리';
COMMENT ON COLUMN users.role IS 'EXECUTIVE/MANAGER/QUALITY_MANAGER/OPERATOR 4단계 권한';
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 2. items (품목 마스터)
-- ============================================================
CREATE TABLE items (
    item_id          BIGSERIAL       NOT NULL,
    item_code        VARCHAR(20)     NOT NULL,
    item_name        VARCHAR(100)    NOT NULL,
    item_type        item_type_enum  NOT NULL,
    category         VARCHAR(50),
    unit             VARCHAR(10)     NOT NULL DEFAULT 'kg',
    unit_weight_g    NUMERIC(10,2),
    shelf_life_days  INTEGER,
    storage_temp_min NUMERIC(4,1),
    storage_temp_max NUMERIC(4,1),
    min_stock_qty    NUMERIC(10,3)   NOT NULL DEFAULT 0,
    origin           VARCHAR(100),
    description      TEXT,
    is_active        BOOLEAN         NOT NULL DEFAULT TRUE,
    is_deleted       BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by       BIGINT          REFERENCES users(user_id),
    PRIMARY KEY (item_id),
    UNIQUE (item_code),
    -- 완제품의 유통기한은 필수
    CONSTRAINT chk_finished_shelf_life
        CHECK (item_type != 'FINISHED' OR shelf_life_days IS NOT NULL)
);
CREATE INDEX idx_items_type_active ON items (item_type, is_active) WHERE is_deleted = FALSE;
CREATE INDEX idx_items_code        ON items (item_code);
COMMENT ON TABLE items IS '품목 마스터 - 원자재/부자재/완제품 통합 관리. 품목코드는 LOT 번호 채번에 사용';
COMMENT ON COLUMN items.shelf_life_days IS '유통기한(일): 포기김치=180, 깍두기=90, 총각=120, 나박=60, 동치미=90';
CREATE TRIGGER trg_items_updated_at BEFORE UPDATE ON items
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 3. partners (거래처)
-- ============================================================
CREATE TABLE partners (
    partner_id      BIGSERIAL          NOT NULL,
    partner_code    VARCHAR(20)        NOT NULL,
    partner_name    VARCHAR(100)       NOT NULL,
    partner_type    partner_type_enum  NOT NULL,
    business_no     VARCHAR(20),
    ceo_name        VARCHAR(50),
    contact_person  VARCHAR(50),
    phone           VARCHAR(20),
    email           VARCHAR(100),
    address         VARCHAR(255),
    supply_items    TEXT,
    payment_terms   VARCHAR(100),
    haccp_cert_yn   BOOLEAN            NOT NULL DEFAULT FALSE,
    haccp_cert_no   VARCHAR(50),
    haccp_expire_dt DATE,
    rating          CHAR(1)            NOT NULL DEFAULT 'B'
                        CHECK (rating IN ('A','B','C','D')),
    memo            TEXT,
    is_active       BOOLEAN            NOT NULL DEFAULT TRUE,
    is_deleted      BOOLEAN            NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP          NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP          NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (partner_id),
    UNIQUE (partner_code)
);
CREATE INDEX idx_partners_type_active ON partners (partner_type, is_active) WHERE is_deleted = FALSE;
CREATE INDEX idx_partners_haccp_expire ON partners (haccp_expire_dt) WHERE haccp_cert_yn = TRUE;
COMMENT ON TABLE partners IS '거래처 마스터 - 구매처(VENDOR)/납품처(CUSTOMER) 통합. HACCP 인증 갱신 추적';
CREATE TRIGGER trg_partners_updated_at BEFORE UPDATE ON partners
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 4. equipment (설비 마스터)
-- ============================================================
CREATE TABLE equipment (
    equipment_id        BIGSERIAL         NOT NULL,
    equipment_code      VARCHAR(20)       NOT NULL,
    equipment_name      VARCHAR(100)      NOT NULL,
    equipment_type      equip_type_enum   NOT NULL,
    location            VARCHAR(100),
    manufacturer        VARCHAR(100),
    model_no            VARCHAR(100),
    serial_no           VARCHAR(100),
    install_date        DATE,
    warranty_expire     DATE,
    sensor_id           VARCHAR(50),
    sensor_tags         JSONB,
    next_inspect_dt     DATE,
    inspect_cycle_days  INTEGER,
    status              equip_status_enum NOT NULL DEFAULT 'NORMAL',
    memo                TEXT,
    is_deleted          BOOLEAN           NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (equipment_id),
    UNIQUE (equipment_code)
);
CREATE INDEX idx_equipment_type   ON equipment (equipment_type);
CREATE INDEX idx_equipment_status ON equipment (status) WHERE is_deleted = FALSE;
CREATE INDEX idx_equipment_sensor ON equipment (sensor_id) WHERE sensor_id IS NOT NULL;
COMMENT ON TABLE equipment IS '설비 마스터 - 절임조/양념믹서/발효고/포장기/냉장창고. sensor_tags JSONB로 IoT 연동';
CREATE TRIGGER trg_equipment_updated_at BEFORE UPDATE ON equipment
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 5. bom (자재명세서)
-- ============================================================
CREATE TABLE bom (
    bom_id          BIGSERIAL    NOT NULL,
    parent_item_id  BIGINT       NOT NULL REFERENCES items(item_id),
    child_item_id   BIGINT       NOT NULL REFERENCES items(item_id),
    quantity        NUMERIC(10,4) NOT NULL
                        CHECK (quantity > 0),
    unit            VARCHAR(10)  NOT NULL,
    loss_rate_pct   NUMERIC(5,2) NOT NULL DEFAULT 0
                        CHECK (loss_rate_pct >= 0 AND loss_rate_pct < 100),
    effective_from  DATE         NOT NULL DEFAULT CURRENT_DATE,
    effective_to    DATE,
    memo            TEXT,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      BIGINT       REFERENCES users(user_id),
    PRIMARY KEY (bom_id),
    UNIQUE (parent_item_id, child_item_id, effective_from)
);
CREATE INDEX idx_bom_parent ON bom (parent_item_id, is_active);
CREATE INDEX idx_bom_child  ON bom (child_item_id);
COMMENT ON TABLE bom IS 'BOM 자재명세서 - 완제품 1단위 생산 소요 원/부자재 정의. 생산계획 MRP 산출 기준';
COMMENT ON COLUMN bom.loss_rate_pct IS '공정 손실율(%). 실 투입량 = quantity * (1 + loss_rate_pct/100)';
CREATE TRIGGER trg_bom_updated_at BEFORE UPDATE ON bom
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 6. quality_standards (품질 기준값)
-- ============================================================
CREATE TABLE quality_standards (
    std_id             BIGSERIAL          NOT NULL,
    item_id            BIGINT             NOT NULL REFERENCES items(item_id),
    inspection_type    inspect_type_enum  NOT NULL,
    check_item         VARCHAR(100)       NOT NULL,
    unit               VARCHAR(20),
    min_value          NUMERIC(10,4),
    max_value          NUMERIC(10,4),
    warning_min        NUMERIC(10,4),
    warning_max        NUMERIC(10,4),
    is_ccp             BOOLEAN            NOT NULL DEFAULT FALSE,
    ccp_no             VARCHAR(20),
    correction_action  TEXT,
    effective_from     DATE               NOT NULL DEFAULT CURRENT_DATE,
    effective_to       DATE,
    created_at         TIMESTAMP          NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP          NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by         BIGINT             REFERENCES users(user_id),
    PRIMARY KEY (std_id),
    -- CCP 항목은 반드시 CCP 번호 필요
    CONSTRAINT chk_ccp_no CHECK (is_ccp = FALSE OR ccp_no IS NOT NULL)
);
CREATE INDEX idx_qstd_item_type ON quality_standards (item_id, inspection_type);
CREATE INDEX idx_qstd_ccp       ON quality_standards (is_ccp) WHERE is_ccp = TRUE;
COMMENT ON TABLE quality_standards IS '품질 기준값 - 품목별 HACCP CCP 및 일반 검사기준. inspection 자동 판정 기준';
COMMENT ON COLUMN quality_standards.is_ccp IS 'HACCP 핵심관리점 여부. CCP-1(염도), CCP-2(pH), CCP-3(온도), CCP-4(대장균)';
CREATE TRIGGER trg_qstd_updated_at BEFORE UPDATE ON quality_standards
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 7. receiving (입고 헤더)
-- ============================================================
CREATE TABLE receiving (
    receiving_id    BIGSERIAL        NOT NULL,
    receiving_no    VARCHAR(30)      NOT NULL,
    partner_id      BIGINT           NOT NULL REFERENCES partners(partner_id),
    receiving_date  DATE             NOT NULL DEFAULT CURRENT_DATE,
    vehicle_no      VARCHAR(20),
    driver_name     VARCHAR(50),
    status          recv_status_enum NOT NULL DEFAULT 'DRAFT',
    memo            TEXT,
    received_by     BIGINT           NOT NULL REFERENCES users(user_id),
    is_deleted      BOOLEAN          NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (receiving_id),
    UNIQUE (receiving_no)
);
CREATE INDEX idx_receiving_date_status ON receiving (receiving_date, status) WHERE is_deleted = FALSE;
CREATE INDEX idx_receiving_partner     ON receiving (partner_id);
COMMENT ON TABLE receiving IS '입고 헤더 - 거래처별 입고 건. receiving_no = RC-YYYYMMDD-NNN 자동채번';
CREATE TRIGGER trg_receiving_updated_at BEFORE UPDATE ON receiving
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 8. receiving_items (입고 라인)
-- ============================================================
CREATE TABLE receiving_items (
    recv_item_id    BIGSERIAL     NOT NULL,
    receiving_id    BIGINT        NOT NULL REFERENCES receiving(receiving_id),
    item_id         BIGINT        NOT NULL REFERENCES items(item_id),
    lot_no          VARCHAR(30)   NOT NULL,
    quantity        NUMERIC(10,3) NOT NULL CHECK (quantity > 0),
    unit            VARCHAR(10)   NOT NULL,
    unit_price      NUMERIC(15,2),
    total_amount    NUMERIC(15,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    origin          VARCHAR(100),
    manufacture_dt  DATE,
    expiry_date     DATE,
    memo            TEXT,
    created_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (recv_item_id),
    UNIQUE (lot_no)
);
CREATE INDEX idx_recv_items_receiving ON receiving_items (receiving_id);
CREATE INDEX idx_recv_items_item      ON receiving_items (item_id);
CREATE INDEX idx_recv_items_lot       ON receiving_items (lot_no);
COMMENT ON TABLE receiving_items IS '입고 라인 - LOT 단위 입고 수량. lot_no는 시스템 자동채번 (fn_generate_lot_no)';
CREATE TRIGGER trg_recv_items_updated_at BEFORE UPDATE ON receiving_items
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 9. inspection (검사 이력)
-- ============================================================
CREATE TABLE inspection (
    inspection_id   BIGSERIAL           NOT NULL,
    inspection_no   VARCHAR(30)         NOT NULL,
    inspection_type inspect_type_enum   NOT NULL,
    ref_table       VARCHAR(50),
    ref_id          BIGINT,
    item_id         BIGINT              REFERENCES items(item_id),
    lot_no          VARCHAR(30)         NOT NULL,
    inspect_date    TIMESTAMP           NOT NULL DEFAULT CURRENT_TIMESTAMP,
    inspector_id    BIGINT              NOT NULL REFERENCES users(user_id),
    equipment_id    BIGINT              REFERENCES equipment(equipment_id),
    haccp_items     JSONB               NOT NULL DEFAULT '{}',
    overall_result  inspect_result_enum NOT NULL,
    fail_reason     TEXT,
    correction_action TEXT,
    photo_urls      JSONB               DEFAULT '[]',
    is_deleted      BOOLEAN             NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP           NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP           NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (inspection_id),
    UNIQUE (inspection_no)
);
CREATE INDEX idx_inspection_type_date  ON inspection (inspection_type, inspect_date) WHERE is_deleted = FALSE;
CREATE INDEX idx_inspection_lot        ON inspection (lot_no);
CREATE INDEX idx_inspection_result     ON inspection (overall_result) WHERE is_deleted = FALSE;
CREATE INDEX idx_inspection_inspector  ON inspection (inspector_id);
-- GIN 인덱스: haccp_items 내부 검색 (CCP 항목 조회, 이탈값 분석)
CREATE INDEX idx_inspection_haccp_gin  ON inspection USING GIN (haccp_items);
COMMENT ON TABLE inspection IS 'HACCP 검사 이력 - 입고/공정/출하 검사 통합. haccp_items JSONB에 CCP 측정값 저장. 3년 보존 필수';
COMMENT ON COLUMN inspection.haccp_items IS '{"version":"1.0","items":[{"check_item":"salinity_pct","measured_value":2.3,"result":"PASS",...}]}';
CREATE TRIGGER trg_inspection_updated_at BEFORE UPDATE ON inspection
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 10. inventory (재고 현황)
-- ============================================================
CREATE TABLE inventory (
    inventory_id  BIGSERIAL       NOT NULL,
    lot_no        VARCHAR(30)     NOT NULL,
    item_id       BIGINT          NOT NULL REFERENCES items(item_id),
    location_code VARCHAR(50)     NOT NULL DEFAULT 'DEFAULT',
    quantity      NUMERIC(10,3)   NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    reserved_qty  NUMERIC(10,3)   NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0),
    available_qty NUMERIC(10,3)   GENERATED ALWAYS AS (quantity - reserved_qty) STORED,
    unit          VARCHAR(10)     NOT NULL DEFAULT 'kg',
    manufacture_dt DATE,
    expiry_date   DATE,
    avg_unit_cost NUMERIC(15,4),
    status        inv_status_enum NOT NULL DEFAULT 'NORMAL',
    last_move_dt  TIMESTAMP,
    is_deleted    BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (inventory_id),
    UNIQUE (lot_no, location_code),
    CONSTRAINT chk_reserved_lte_qty CHECK (reserved_qty <= quantity)
);
CREATE INDEX idx_inventory_item_status ON inventory (item_id, status) WHERE is_deleted = FALSE;
CREATE INDEX idx_inventory_lot         ON inventory (lot_no);
-- 유통기한 임박 알림 쿼리 최적화
CREATE INDEX idx_inventory_expiry      ON inventory (expiry_date)
    WHERE status = 'NORMAL' AND is_deleted = FALSE;
COMMENT ON TABLE inventory IS '재고 현황 - LOT+위치 단위 실시간 재고. available_qty(가용재고) = quantity - reserved_qty 자동 산출';
CREATE TRIGGER trg_inventory_updated_at BEFORE UPDATE ON inventory
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 11. inventory_transactions (재고 이동 이력) - 월별 파티셔닝
-- ============================================================
CREATE TABLE inventory_transactions (
    tx_id          BIGSERIAL         NOT NULL,
    tx_no          VARCHAR(30)       NOT NULL,
    lot_no         VARCHAR(30)       NOT NULL,
    item_id        BIGINT            NOT NULL REFERENCES items(item_id),
    tx_type        inv_tx_type_enum  NOT NULL,
    ref_table      VARCHAR(50),
    ref_id         BIGINT,
    from_location  VARCHAR(50),
    to_location    VARCHAR(50),
    qty_before     NUMERIC(10,3),
    qty_change     NUMERIC(10,3)     NOT NULL,
    qty_after      NUMERIC(10,3),
    unit           VARCHAR(10)       NOT NULL DEFAULT 'kg',
    unit_cost      NUMERIC(15,4),
    reason         VARCHAR(255),
    worker_id      BIGINT            REFERENCES users(user_id),
    tx_dt          TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at     TIMESTAMP         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tx_id, created_at)
) PARTITION BY RANGE (created_at);

-- 초기 파티션 (2026년 4~6월)
CREATE TABLE inventory_transactions_2026_04
    PARTITION OF inventory_transactions
    FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');
CREATE TABLE inventory_transactions_2026_05
    PARTITION OF inventory_transactions
    FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
CREATE TABLE inventory_transactions_2026_06
    PARTITION OF inventory_transactions
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
CREATE TABLE inventory_transactions_2026_07
    PARTITION OF inventory_transactions
    FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');
CREATE TABLE inventory_transactions_2026_08
    PARTITION OF inventory_transactions
    FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');
CREATE TABLE inventory_transactions_2026_09
    PARTITION OF inventory_transactions
    FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');
CREATE TABLE inventory_transactions_2026_10
    PARTITION OF inventory_transactions
    FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
CREATE TABLE inventory_transactions_2026_11
    PARTITION OF inventory_transactions
    FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
CREATE TABLE inventory_transactions_2026_12
    PARTITION OF inventory_transactions
    FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

CREATE INDEX idx_invtx_lot_dt   ON inventory_transactions (lot_no, tx_dt);
CREATE INDEX idx_invtx_type_dt  ON inventory_transactions (tx_type, tx_dt);
CREATE INDEX idx_invtx_ref      ON inventory_transactions (ref_table, ref_id);
CREATE INDEX idx_invtx_item_dt  ON inventory_transactions (item_id, tx_dt);
COMMENT ON TABLE inventory_transactions IS '재고 이동 이력 - 모든 재고 변동 불변 로그. 월별 파티셔닝으로 대용량 처리';


-- ============================================================
-- 12. production_plan (생산 계획)
-- ============================================================
CREATE TABLE production_plan (
    plan_id          BIGSERIAL        NOT NULL,
    plan_no          VARCHAR(30)      NOT NULL,
    plan_type        plan_type_enum   NOT NULL DEFAULT 'DAILY',
    item_id          BIGINT           NOT NULL REFERENCES items(item_id),
    plan_date        DATE,
    plan_week_start  DATE,
    planned_qty      NUMERIC(10,3)    NOT NULL CHECK (planned_qty > 0),
    unit             VARCHAR(10)      NOT NULL DEFAULT 'kg',
    equipment_id     BIGINT           REFERENCES equipment(equipment_id),
    planned_by       BIGINT           REFERENCES users(user_id),
    status           plan_status_enum NOT NULL DEFAULT 'DRAFT',
    memo             TEXT,
    is_deleted       BOOLEAN          NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (plan_id),
    UNIQUE (plan_no),
    -- DAILY는 plan_date 필수, WEEKLY는 plan_week_start 필수
    CONSTRAINT chk_plan_date CHECK (
        (plan_type = 'DAILY' AND plan_date IS NOT NULL) OR
        (plan_type = 'WEEKLY' AND plan_week_start IS NOT NULL)
    )
);
CREATE INDEX idx_prodplan_date_item ON production_plan (plan_date, item_id) WHERE is_deleted = FALSE;
CREATE INDEX idx_prodplan_status    ON production_plan (status) WHERE is_deleted = FALSE;
COMMENT ON TABLE production_plan IS '생산 계획 - 일별(DAILY)/주별(WEEKLY) 완제품 생산 목표. BOM 기반 MRP 산출 기준';
CREATE TRIGGER trg_prodplan_updated_at BEFORE UPDATE ON production_plan
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 13. production_result (생산 실적)
-- ============================================================
CREATE TABLE production_result (
    result_id        BIGSERIAL     NOT NULL,
    result_no        VARCHAR(30)   NOT NULL,
    plan_id          BIGINT        REFERENCES production_plan(plan_id),
    item_id          BIGINT        NOT NULL REFERENCES items(item_id),
    lot_no           VARCHAR(30)   NOT NULL,
    equipment_id     BIGINT        REFERENCES equipment(equipment_id),
    operator_id      BIGINT        NOT NULL REFERENCES users(user_id),
    start_dt         TIMESTAMP     NOT NULL,
    end_dt           TIMESTAMP,
    planned_qty      NUMERIC(10,3),
    actual_qty       NUMERIC(10,3) NOT NULL CHECK (actual_qty >= 0),
    defect_qty       NUMERIC(10,3) NOT NULL DEFAULT 0 CHECK (defect_qty >= 0),
    -- 달성률(%) = actual_qty / planned_qty * 100 (planned_qty > 0인 경우만)
    achievement_rate NUMERIC(5,2)  GENERATED ALWAYS AS (
        CASE WHEN planned_qty > 0 THEN ROUND((actual_qty / planned_qty * 100)::NUMERIC, 2)
             ELSE NULL END
    ) STORED,
    -- 불량률(%) = defect_qty / actual_qty * 100 (actual_qty > 0인 경우만)
    defect_rate      NUMERIC(5,2)  GENERATED ALWAYS AS (
        CASE WHEN actual_qty > 0 THEN ROUND((defect_qty / actual_qty * 100)::NUMERIC, 2)
             ELSE 0 END
    ) STORED,
    unit             VARCHAR(10)   NOT NULL DEFAULT 'kg',
    process_params   JSONB         DEFAULT '{}',
    memo             TEXT,
    is_deleted       BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (result_id),
    UNIQUE (result_no),
    CONSTRAINT chk_defect_lte_actual CHECK (defect_qty <= actual_qty)
);
CREATE INDEX idx_prodresult_lot      ON production_result (lot_no);
CREATE INDEX idx_prodresult_item_dt  ON production_result (item_id, start_dt) WHERE is_deleted = FALSE;
CREATE INDEX idx_prodresult_operator ON production_result (operator_id);
-- GIN 인덱스: 발효 파라미터 분석 쿼리 (salinity_pct, ferment_temp 등 검색)
CREATE INDEX idx_prodresult_params_gin ON production_result USING GIN (process_params);
COMMENT ON TABLE production_result IS '생산 실적 - achievement_rate/defect_rate 자동 산출. process_params JSONB에 발효 공정 파라미터 저장';
COMMENT ON COLUMN production_result.process_params IS '{"salinity_pct":2.3,"seasoning_ratio":0.15,"ferment_temp_c":4.0,"ferment_hours":48,"initial_ph":6.2,"final_ph":4.8,...}';
CREATE TRIGGER trg_prodresult_updated_at BEFORE UPDATE ON production_result
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 14. shipment (출하 헤더)
-- ============================================================
CREATE TABLE shipment (
    shipment_id      BIGSERIAL        NOT NULL,
    shipment_no      VARCHAR(30)      NOT NULL,
    partner_id       BIGINT           NOT NULL REFERENCES partners(partner_id),
    shipment_date    DATE             NOT NULL DEFAULT CURRENT_DATE,
    vehicle_no       VARCHAR(20),
    driver_name      VARCHAR(50),
    delivery_addr    VARCHAR(255),
    delivery_temp_c  NUMERIC(5,2),
    total_amount     NUMERIC(15,2),
    status           ship_status_enum NOT NULL DEFAULT 'PLANNED',
    shipped_by       BIGINT           REFERENCES users(user_id),
    memo             TEXT,
    is_deleted       BOOLEAN          NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (shipment_id),
    UNIQUE (shipment_no)
);
CREATE INDEX idx_shipment_date_partner ON shipment (shipment_date, partner_id) WHERE is_deleted = FALSE;
CREATE INDEX idx_shipment_status       ON shipment (status) WHERE is_deleted = FALSE;
COMMENT ON TABLE shipment IS '출하 헤더 - 납품처별 출하 건. shipment_no = SH-YYYYMMDD-NNN 자동채번';
CREATE TRIGGER trg_shipment_updated_at BEFORE UPDATE ON shipment
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 15. shipment_items (출하 라인)
-- ============================================================
CREATE TABLE shipment_items (
    ship_item_id  BIGSERIAL     NOT NULL,
    shipment_id   BIGINT        NOT NULL REFERENCES shipment(shipment_id),
    item_id       BIGINT        NOT NULL REFERENCES items(item_id),
    lot_no        VARCHAR(30)   NOT NULL,
    quantity      NUMERIC(10,3) NOT NULL CHECK (quantity > 0),
    unit          VARCHAR(10)   NOT NULL,
    unit_price    NUMERIC(15,2),
    total_amount  NUMERIC(15,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    expiry_date   DATE,
    memo          TEXT,
    created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (ship_item_id)
);
CREATE INDEX idx_shipitems_shipment ON shipment_items (shipment_id);
CREATE INDEX idx_shipitems_item     ON shipment_items (item_id);
CREATE INDEX idx_shipitems_lot      ON shipment_items (lot_no);
COMMENT ON TABLE shipment_items IS '출하 라인 - LOT 단위 출하 수량. lot_no로 생산 이력 역추적 가능';
CREATE TRIGGER trg_shipitems_updated_at BEFORE UPDATE ON shipment_items
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 16. anomaly_log (AI 이상 감지 로그)
-- ============================================================
CREATE TABLE anomaly_log (
    anomaly_id        BIGSERIAL           NOT NULL,
    detected_at       TIMESTAMP(3)        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    anomaly_type      anomaly_type_enum   NOT NULL,
    severity          severity_enum       NOT NULL DEFAULT 'MEDIUM',
    equipment_id      BIGINT              REFERENCES equipment(equipment_id),
    item_id           BIGINT              REFERENCES items(item_id),
    lot_no            VARCHAR(30),
    title             VARCHAR(200)        NOT NULL,
    description       TEXT                NOT NULL,
    ai_model          VARCHAR(100),
    confidence_score  NUMERIC(5,4)        CHECK (confidence_score BETWEEN 0 AND 1),
    sensor_data       JSONB               DEFAULT '{}',
    suggested_action  TEXT,
    acknowledged_at   TIMESTAMP,
    acknowledged_by   BIGINT              REFERENCES users(user_id),
    resolved_at       TIMESTAMP,
    resolved_by       BIGINT              REFERENCES users(user_id),
    resolve_action    TEXT,
    status            anomaly_status_enum NOT NULL DEFAULT 'ACTIVE',
    is_deleted        BOOLEAN             NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMP           NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP           NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (anomaly_id)
);
CREATE INDEX idx_anomaly_detected_sev ON anomaly_log (detected_at, severity) WHERE is_deleted = FALSE;
CREATE INDEX idx_anomaly_status       ON anomaly_log (status) WHERE status = 'ACTIVE';
CREATE INDEX idx_anomaly_equipment    ON anomaly_log (equipment_id);
CREATE INDEX idx_anomaly_lot          ON anomaly_log (lot_no) WHERE lot_no IS NOT NULL;
-- GIN 인덱스: sensor_data 내 이상값 분석
CREATE INDEX idx_anomaly_sensor_gin   ON anomaly_log USING GIN (sensor_data);
COMMENT ON TABLE anomaly_log IS 'AI 이상 감지 로그 - 센서/품질/공정/설비/HACCP 이상. AI 신뢰도 + 담당자 확인 추적';
CREATE TRIGGER trg_anomaly_updated_at BEFORE UPDATE ON anomaly_log
    FOR EACH ROW EXECUTE FUNCTION fn_update_updated_at();


-- ============================================================
-- 17. audit_logs (감사 추적 로그) - 월별 파티셔닝, HACCP 3년 보존
-- ============================================================
CREATE TABLE audit_logs (
    audit_id       BIGSERIAL      NOT NULL,
    table_name     VARCHAR(100)   NOT NULL,
    record_id      BIGINT,
    operation      audit_op_enum  NOT NULL,
    user_id        BIGINT,
    session_id     VARCHAR(100),
    ip_address     VARCHAR(45),
    old_values     JSONB,
    new_values     JSONB,
    changed_fields TEXT[],
    log_dt         TIMESTAMP(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at     TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (audit_id, created_at)
) PARTITION BY RANGE (created_at);

-- 초기 파티션 (2026년 4~6월)
CREATE TABLE audit_logs_2026_04
    PARTITION OF audit_logs
    FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');
CREATE TABLE audit_logs_2026_05
    PARTITION OF audit_logs
    FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
CREATE TABLE audit_logs_2026_06
    PARTITION OF audit_logs
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
CREATE TABLE audit_logs_2026_07
    PARTITION OF audit_logs
    FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');
CREATE TABLE audit_logs_2026_08
    PARTITION OF audit_logs
    FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');
CREATE TABLE audit_logs_2026_09
    PARTITION OF audit_logs
    FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');
CREATE TABLE audit_logs_2026_10
    PARTITION OF audit_logs
    FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
CREATE TABLE audit_logs_2026_11
    PARTITION OF audit_logs
    FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
CREATE TABLE audit_logs_2026_12
    PARTITION OF audit_logs
    FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

CREATE INDEX idx_auditlog_table_rec  ON audit_logs (table_name, record_id);
CREATE INDEX idx_auditlog_user_dt    ON audit_logs (user_id, log_dt);
CREATE INDEX idx_auditlog_op         ON audit_logs (operation);
COMMENT ON TABLE audit_logs IS 'HACCP 감사 추적 로그 - 월별 파티셔닝, 36개월(3년) 보존 의무. old/new_values JSONB 전체 레코드 스냅샷';


-- ============================================================
-- LOT 번호 자동채번 함수
-- ============================================================
-- 형식: KK-YYYYMMDD-{item_code}-{NNN}
-- 예시: KK-20260424-BAE-001
-- NNN: 당일 + 동일 품목코드 기준 순번

CREATE OR REPLACE FUNCTION fn_generate_lot_no(
    p_item_code VARCHAR,
    p_date      DATE DEFAULT CURRENT_DATE
)
RETURNS VARCHAR AS $$
DECLARE
    v_date_str  VARCHAR;
    v_prefix    VARCHAR;
    v_seq       INTEGER;
    v_lot_no    VARCHAR;
BEGIN
    v_date_str := TO_CHAR(p_date, 'YYYYMMDD');
    v_prefix   := 'KK-' || v_date_str || '-' || UPPER(TRIM(p_item_code));

    -- 당일 동일 prefix LOT 중 최대 순번 조회
    SELECT COALESCE(
        MAX(
            CAST(
                SUBSTRING(lot_no FROM LENGTH(v_prefix) + 2)
                AS INTEGER
            )
        ), 0
    ) + 1
    INTO v_seq
    FROM receiving_items
    WHERE lot_no LIKE v_prefix || '-%'
      AND LEFT(lot_no, LENGTH(v_prefix)) = v_prefix;

    v_lot_no := v_prefix || '-' || LPAD(v_seq::TEXT, 3, '0');
    RETURN v_lot_no;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION fn_generate_lot_no IS '김치 LOT 번호 자동채번. KK-YYYYMMDD-{품목코드}-{NNN} 형식. 당일+품목코드 기준 순번';


-- ============================================================
-- 감사 로그 자동 기록 함수 및 트리거
-- ============================================================
-- HACCP 필수 기록 테이블에 대한 INSERT/UPDATE/DELETE 자동 감사

CREATE OR REPLACE FUNCTION fn_audit_log()
RETURNS TRIGGER AS $$
DECLARE
    v_old_values  JSONB;
    v_new_values  JSONB;
    v_record_id   BIGINT;
    v_user_id     BIGINT;
    v_changed     TEXT[];
    v_key         TEXT;
BEGIN
    -- 현재 세션의 사용자 ID (애플리케이션에서 SET app.current_user_id = N 으로 설정)
    BEGIN
        v_user_id := NULLIF(current_setting('app.current_user_id', TRUE), '')::BIGINT;
    EXCEPTION WHEN OTHERS THEN
        v_user_id := NULL;
    END;

    IF TG_OP = 'DELETE' THEN
        v_old_values := to_jsonb(OLD);
        v_new_values := NULL;
        v_record_id  := COALESCE(
            (to_jsonb(OLD) ->> (TG_TABLE_NAME || '_id'))::BIGINT,
            (to_jsonb(OLD) ->> (RTRIM(TG_TABLE_NAME, 's') || '_id'))::BIGINT,
            (to_jsonb(OLD) ->> 'id')::BIGINT
        );
        v_changed := NULL;

    ELSIF TG_OP = 'INSERT' THEN
        v_old_values := NULL;
        v_new_values := to_jsonb(NEW);
        v_record_id  := COALESCE(
            (to_jsonb(NEW) ->> (TG_TABLE_NAME || '_id'))::BIGINT,
            (to_jsonb(NEW) ->> (RTRIM(TG_TABLE_NAME, 's') || '_id'))::BIGINT,
            (to_jsonb(NEW) ->> 'id')::BIGINT
        );
        v_changed := NULL;

    ELSE -- UPDATE
        v_old_values := to_jsonb(OLD);
        v_new_values := to_jsonb(NEW);
        v_record_id  := COALESCE(
            (to_jsonb(NEW) ->> (TG_TABLE_NAME || '_id'))::BIGINT,
            (to_jsonb(NEW) ->> (RTRIM(TG_TABLE_NAME, 's') || '_id'))::BIGINT,
            (to_jsonb(NEW) ->> 'id')::BIGINT
        );
        -- 변경된 컬럼 목록 추출
        SELECT ARRAY_AGG(key)
        INTO v_changed
        FROM jsonb_each(v_old_values) AS o(key, value)
        WHERE NOT (v_new_values ? key AND (v_new_values ->> key) IS NOT DISTINCT FROM (v_old_values ->> key));
    END IF;

    INSERT INTO audit_logs (
        table_name, record_id, operation,
        user_id, old_values, new_values,
        changed_fields, log_dt, created_at
    ) VALUES (
        TG_TABLE_NAME, v_record_id, TG_OP::audit_op_enum,
        v_user_id, v_old_values, v_new_values,
        v_changed, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
    );

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION fn_audit_log IS 'HACCP 감사 추적 트리거 함수. 애플리케이션은 SET app.current_user_id=N 으로 사용자 전달';

-- HACCP 핵심 기록 테이블에 감사 트리거 적용
CREATE TRIGGER trg_audit_inspection
    AFTER INSERT OR UPDATE OR DELETE ON inspection
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE TRIGGER trg_audit_production_result
    AFTER INSERT OR UPDATE OR DELETE ON production_result
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE TRIGGER trg_audit_receiving
    AFTER INSERT OR UPDATE OR DELETE ON receiving
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE TRIGGER trg_audit_receiving_items
    AFTER INSERT OR UPDATE OR DELETE ON receiving_items
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE TRIGGER trg_audit_shipment
    AFTER INSERT OR UPDATE OR DELETE ON shipment
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE TRIGGER trg_audit_shipment_items
    AFTER INSERT OR UPDATE OR DELETE ON shipment_items
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE TRIGGER trg_audit_quality_standards
    AFTER INSERT OR UPDATE OR DELETE ON quality_standards
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

CREATE TRIGGER trg_audit_users
    AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log();


-- ============================================================
-- 유용한 뷰 정의
-- ============================================================

-- 현재 유효 재고 현황 뷰 (유통기한 임박 정보 포함)
CREATE OR REPLACE VIEW v_inventory_status AS
SELECT
    inv.inventory_id,
    inv.lot_no,
    i.item_code,
    i.item_name,
    i.item_type,
    inv.location_code,
    inv.quantity,
    inv.reserved_qty,
    inv.available_qty,
    inv.unit,
    inv.expiry_date,
    inv.status,
    CASE
        WHEN inv.expiry_date IS NOT NULL
        THEN inv.expiry_date - CURRENT_DATE
        ELSE NULL
    END AS days_to_expiry,
    CASE
        WHEN inv.expiry_date IS NOT NULL AND inv.expiry_date - CURRENT_DATE <= 7 THEN 'CRITICAL'
        WHEN inv.expiry_date IS NOT NULL AND inv.expiry_date - CURRENT_DATE <= 30 THEN 'WARNING'
        ELSE 'OK'
    END AS expiry_alert,
    inv.last_move_dt,
    inv.updated_at
FROM inventory inv
JOIN items i ON i.item_id = inv.item_id
WHERE inv.is_deleted = FALSE
  AND inv.status != 'EXPIRED'
  AND inv.quantity > 0;

COMMENT ON VIEW v_inventory_status IS '실시간 재고 현황 뷰 - 유통기한 임박 알림(7일=CRITICAL, 30일=WARNING) 포함';

-- HACCP CCP 검사 현황 뷰
CREATE OR REPLACE VIEW v_ccp_inspection_summary AS
SELECT
    ins.inspection_id,
    ins.inspection_no,
    ins.inspection_type,
    ins.lot_no,
    i.item_name,
    ins.inspect_date,
    u.full_name AS inspector_name,
    ins.overall_result,
    (ins.haccp_items -> 'items') AS ccp_details,
    ins.correction_action
FROM inspection ins
JOIN items i ON i.item_id = ins.item_id
JOIN users u ON u.user_id = ins.inspector_id
WHERE ins.is_deleted = FALSE
ORDER BY ins.inspect_date DESC;

COMMENT ON VIEW v_ccp_inspection_summary IS 'HACCP CCP 검사 요약 뷰 - 검사자/결과/CCP 상세 한 번에 조회';

-- 생산 실적 KPI 뷰 (일별 달성률)
CREATE OR REPLACE VIEW v_production_kpi_daily AS
SELECT
    DATE(pr.start_dt)            AS prod_date,
    i.item_name,
    COUNT(pr.result_id)          AS batch_count,
    SUM(pr.planned_qty)          AS total_planned,
    SUM(pr.actual_qty)           AS total_actual,
    SUM(pr.defect_qty)           AS total_defect,
    ROUND(AVG(pr.achievement_rate), 2) AS avg_achievement_rate,
    ROUND(AVG(pr.defect_rate), 2)      AS avg_defect_rate,
    pr.unit
FROM production_result pr
JOIN items i ON i.item_id = pr.item_id
WHERE pr.is_deleted = FALSE
GROUP BY DATE(pr.start_dt), i.item_name, pr.unit
ORDER BY prod_date DESC, i.item_name;

COMMENT ON VIEW v_production_kpi_daily IS '일별 생산 KPI - 달성률/불량률 집계. 대시보드 핵심 지표';

-- ============================================================
-- 완료 메시지
-- ============================================================
DO $$
BEGIN
    RAISE NOTICE '============================================================';
    RAISE NOTICE '꽃순이김치 AI MES - V1 스키마 초기화 완료';
    RAISE NOTICE '생성 테이블: users, items, partners, equipment, bom,';
    RAISE NOTICE '             quality_standards, receiving, receiving_items,';
    RAISE NOTICE '             inspection, inventory, inventory_transactions,';
    RAISE NOTICE '             production_plan, production_result, shipment,';
    RAISE NOTICE '             shipment_items, anomaly_log, audit_logs';
    RAISE NOTICE '생성 함수  : fn_update_updated_at, fn_generate_lot_no, fn_audit_log';
    RAISE NOTICE '생성 뷰    : v_inventory_status, v_ccp_inspection_summary, v_production_kpi_daily';
    RAISE NOTICE '============================================================';
END $$;
