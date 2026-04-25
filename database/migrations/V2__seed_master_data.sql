-- ============================================================
-- 꽃순이김치 AI MES - 기준 마스터 데이터 (시드)
-- Version   : V2
-- Date      : 2026-04-24
-- Target    : PostgreSQL 16 (로컬 설치)
-- ============================================================
-- 실행 방법 (로컬 PostgreSQL):
--   psql -U postgres -c "CREATE DATABASE kkotsuni_mes;"
--   psql -U postgres -d kkotsuni_mes -f V1__init_schema.sql
--   psql -U postgres -d kkotsuni_mes -f V2__seed_master_data.sql
-- ============================================================
-- 데이터 구성:
--   1. 관리자 계정 (1명)
--   2. 원자재 10종
--   3. 부자재 5종
--   4. 완제품 7종
--   5. 구매처 5개
--   6. 납품처 5개
--   7. 설비 6대
--   8. BOM 데이터 (포기김치 2kg 기준 예시)
--   9. 품질 기준값 (HACCP CCP 포함)
-- ============================================================

BEGIN;

-- ============================================================
-- 1. 관리자 계정
-- ============================================================
-- 비밀번호: Admin1234!
-- bcrypt hash (cost=12) - 실제 운영 시 반드시 교체 필요
INSERT INTO users (
    username, password_hash, full_name, role,
    employee_no, department, haccp_trained, haccp_train_dt, is_active
) VALUES (
    'admin@kkotsuni.com',
    '$2a$12$H7GAohVNiGAUWxeKDeeDR.1b7gp3p6q4UdrndLIvt2S4y2omk9fS6',
    '시스템관리자',
    'EXECUTIVE',
    'EMP-001',
    '경영지원팀',
    TRUE,
    '2026-01-15',
    TRUE
);

-- ============================================================
-- 2. 품목 마스터: 원자재 10종
-- ============================================================
INSERT INTO items (
    item_code, item_name, item_type, category,
    unit, storage_temp_min, storage_temp_max,
    origin, description, created_by
) VALUES
-- 배추류
('BAE',   '배추(생)',        'RAW_MATERIAL', '배추류',   'kg',  0,  5,  '강원도 평창', '봄/가을 고랭지 배추. 수분 90% 이하 기준',      1),
('PBAE',  '절임배추',        'RAW_MATERIAL', '배추류',   'kg',  0,  5,  '국내산',       '천일염 절임 완료 배추. 염도 2~3% 기준',         1),
('MU',    '무',              'RAW_MATERIAL', '채소류',   'kg',  0,  5,  '강원도 평창', '깍두기/동치미용 무. 단단하고 매끈한 것',         1),
-- 양념류
('GOCHU', '고추가루',        'RAW_MATERIAL', '양념류',   'kg',  5, 25,  '강원도',       '고운 고추가루. 수분 12% 이하',                  1),
('MAUL',  '마늘',            'RAW_MATERIAL', '양념류',   'kg',  0,  5,  '강원도 대관령', '깐마늘 또는 마늘가루',                         1),
('SAENG', '생강',            'RAW_MATERIAL', '양념류',   'kg',  0,  5,  '강원도 대관령', '껍질 제거 생강',                               1),
('JEOT',  '젓갈(새우젓)',    'RAW_MATERIAL', '젓갈류',   'kg',  0,  5,  '영월',         'HACCP 인증 젓갈업체 납품. 염도 20~25%',         1),
('PA',    '파(쪽파)',        'RAW_MATERIAL', '채소류',   'kg',  0,  5,  '국내산',       '쪽파. 신선하고 청결한 것',                      1),
('YANG',  '양파',            'RAW_MATERIAL', '채소류',   'kg',  5, 20,  '국내산',       '중형 양파',                                     1),
('SOGUM', '소금(천일염)',    'RAW_MATERIAL', '소금류',   'kg',  5, 30,  '강원도 정선', '천일염. NaCl 85% 이상',                         1);


-- ============================================================
-- 3. 품목 마스터: 부자재 5종
-- ============================================================
INSERT INTO items (
    item_code, item_name, item_type, category,
    unit, description, created_by
) VALUES
('BOX-5K',  '포장박스 5kg',   'SUB_MATERIAL', '포장재', 'EA', '5kg 완제품 외부 포장 골판지 박스',     1),
('BOX-10K', '포장박스 10kg',  'SUB_MATERIAL', '포장재', 'EA', '10kg 완제품 외부 포장 골판지 박스',    1),
('PEFILM',  'PE필름',         'SUB_MATERIAL', '포장재', 'm',  '식품용 PE 내부 포장 필름',             1),
('LABEL',   '라벨(완제품)',   'SUB_MATERIAL', '포장재', 'EA', '완제품 표시사항 라벨. HACCP 표시 포함',1),
('VINYL',   '비닐팩',         'SUB_MATERIAL', '포장재', 'EA', '내용물 직접 접촉 식품용 비닐팩',       1);


-- ============================================================
-- 4. 품목 마스터: 완제품 7종
-- ============================================================
-- 유통기한: 포기김치=180일, 깍두기=90일, 총각김치=120일, 나박김치=60일, 동치미=90일
-- 보관온도: 냉장 0~5°C (발효 완료품 기준)
INSERT INTO items (
    item_code, item_name, item_type, category,
    unit, unit_weight_g, shelf_life_days,
    storage_temp_min, storage_temp_max,
    min_stock_qty, description, created_by
) VALUES
('PKK-2K',  '포기김치 2kg',    'FINISHED', '포기김치',  'EA',  2000, 180,  0, 5,  100, '포기김치 2kg 소비자 포장. 주력 납품 품목',    1),
('PKK-5K',  '포기김치 5kg',    'FINISHED', '포기김치',  'EA',  5000, 180,  0, 5,   50, '포기김치 5kg 업소용',                         1),
('PKK-10K', '포기김치 10kg',   'FINISHED', '포기김치',  'EA', 10000, 180,  0, 5,   30, '포기김치 10kg 급식/도매용',                   1),
('KKD',     '깍두기 2kg',      'FINISHED', '깍두기',    'EA',  2000,  90,  0, 5,   50, '깍두기 2kg. 무 큐브 절임 양념',               1),
('CHONG',   '총각김치 2kg',    'FINISHED', '총각김치',  'EA',  2000, 120,  0, 5,   30, '총각김치(총각무) 2kg',                        1),
('NABAK',   '나박김치 2kg',    'FINISHED', '나박김치',  'EA',  2000,  60,  0, 5,   20, '나박김치 2kg. 국물김치. 유통기한 단기',        1),
('DONG',    '동치미 2kg',      'FINISHED', '동치미',    'EA',  2000,  90,  0, 5,   20, '동치미 2kg. 겨울 특산품',                     1);


-- ============================================================
-- 5. 거래처: 구매처 5개 (VENDOR)
-- ============================================================
INSERT INTO partners (
    partner_code, partner_name, partner_type,
    contact_person, phone, address,
    supply_items, haccp_cert_yn, rating,
    created_at, updated_at
) VALUES
('VND-001', '평창농협',          'VENDOR', '김평창', '033-330-1234', '강원특별자치도 평창군 평창읍 농협로 1',   '배추, 무, 파, 양파',         TRUE, 'A', NOW(), NOW()),
('VND-002', '강원고추가루',      'VENDOR', '이고추', '033-560-2345', '강원특별자치도 평창군 진부면 고추로 22',  '고추가루',                   TRUE, 'A', NOW(), NOW()),
('VND-003', '영월젓갈',          'VENDOR', '박젓갈', '033-370-3456', '강원특별자치도 영월군 영월읍 젓갈로 5',   '새우젓, 멸치액젓',           TRUE, 'B', NOW(), NOW()),
('VND-004', '정선소금',          'VENDOR', '최소금', '033-560-4567', '강원특별자치도 정선군 정선읍 소금길 10',  '천일염, 정제염',             FALSE,'B', NOW(), NOW()),
('VND-005', '대관령마늘생강',    'VENDOR', '강마늘', '033-335-5678', '강원특별자치도 평창군 대관령면 마늘길 3', '마늘, 생강',                 FALSE,'A', NOW(), NOW());


-- ============================================================
-- 6. 거래처: 납품처 5개 (CUSTOMER)
-- ============================================================
INSERT INTO partners (
    partner_code, partner_name, partner_type,
    contact_person, phone, address,
    payment_terms, rating,
    created_at, updated_at
) VALUES
('CST-001', '이마트 강릉점',    'CUSTOMER', '정이마', '033-640-1111', '강원특별자치도 강릉시 강릉대로 100',       '월 2회 정산',   'A', NOW(), NOW()),
('CST-002', '롯데마트 원주점',  'CUSTOMER', '한롯데', '033-750-2222', '강원특별자치도 원주시 원주로 200',         '월 1회 정산',   'A', NOW(), NOW()),
('CST-003', '로컬푸드 평창',    'CUSTOMER', '유로컬', '033-330-3333', '강원특별자치도 평창군 평창읍 로컬로 15',   '주 1회 정산',   'B', NOW(), NOW()),
('CST-004', '평창군청 급식',    'CUSTOMER', '오급식', '033-330-4444', '강원특별자치도 평창군 평창읍 군청로 1',    '분기 정산',     'A', NOW(), NOW()),
('CST-005', '강원도청',         'CUSTOMER', '서도청', '033-249-5555', '강원특별자치도 춘천시 중앙로 1',           '월 1회 정산',   'A', NOW(), NOW());


-- ============================================================
-- 7. 설비 마스터: 6대
-- ============================================================
INSERT INTO equipment (
    equipment_code, equipment_name, equipment_type,
    location, inspect_cycle_days, status,
    sensor_tags
) VALUES
(
    'SALT-01', '절임조1호', 'SALTING', '절임실 1F', 7, 'NORMAL',
    '{"iot_device_id":"SALT-TANK-01","protocol":"MQTT","topic":"mes/equip/SALT-01","metrics":["temperature_c","salinity_pct"],"poll_interval_sec":60}'
),
(
    'SALT-02', '절임조2호', 'SALTING', '절임실 1F', 7, 'NORMAL',
    '{"iot_device_id":"SALT-TANK-02","protocol":"MQTT","topic":"mes/equip/SALT-02","metrics":["temperature_c","salinity_pct"],"poll_interval_sec":60}'
),
(
    'MIX-01', '양념믹서1호', 'SEASONING', '양념실 1F', 14, 'NORMAL',
    '{"iot_device_id":"MIX-01","protocol":"MQTT","topic":"mes/equip/MIX-01","metrics":["temperature_c","rpm"],"poll_interval_sec":30}'
),
(
    'PKG-01', '포장기1호', 'PACKING', '포장실 1F', 7, 'NORMAL',
    '{"iot_device_id":"PKG-01","protocol":"MQTT","topic":"mes/equip/PKG-01","metrics":["seal_temp_c","pack_count"],"poll_interval_sec":10}'
),
(
    'FERM-01', '냉장숙성고1호', 'FERMENT', '숙성실 1F', 30, 'NORMAL',
    '{"iot_device_id":"FERM-01","protocol":"MQTT","topic":"mes/equip/FERM-01","metrics":["temperature_c","humidity_pct"],"poll_interval_sec":300,"alert_thresholds":{"temperature_c":{"min":0,"max":5}}}'
),
(
    'STG-A', '냉장창고A', 'STORAGE', '창고동 1F', 30, 'NORMAL',
    '{"iot_device_id":"STG-A","protocol":"MQTT","topic":"mes/equip/STG-A","metrics":["temperature_c","humidity_pct"],"poll_interval_sec":300,"alert_thresholds":{"temperature_c":{"min":0,"max":5}}}'
);


-- ============================================================
-- 8. BOM 데이터: 포기김치 2kg (PKK-2K) 기준
-- ============================================================
-- PKK-2K 1EA 생산에 필요한 원자재/부자재
-- (실제 레시피 기반 예시값. 생산팀 확정 후 수정 필요)

INSERT INTO bom (
    parent_item_id, child_item_id, quantity, unit,
    loss_rate_pct, effective_from, memo, created_by
)
SELECT
    p.item_id AS parent_item_id,
    c.item_id AS child_item_id,
    v.quantity,
    v.unit,
    v.loss_rate_pct,
    '2026-04-24'::DATE,
    v.memo,
    1
FROM (VALUES
    -- (child_item_code, quantity, unit, loss_rate_pct, memo)
    ('PBAE',   1.600, 'kg',  5.0, '절임배추 투입량. 완제품 대비 1.6배'),
    ('GOCHU',  0.050, 'kg',  2.0, '고추가루 50g/2kg'),
    ('MAUL',   0.030, 'kg',  3.0, '마늘 30g/2kg'),
    ('SAENG',  0.010, 'kg',  3.0, '생강 10g/2kg'),
    ('JEOT',   0.020, 'kg',  1.0, '새우젓 20g/2kg'),
    ('PA',     0.040, 'kg', 10.0, '쪽파 40g/2kg (다듬기 손실 10%)'),
    ('YANG',   0.030, 'kg',  5.0, '양파 30g/2kg'),
    ('VINYL',  1.000, 'EA',  0.0, '비닐팩 1개'),
    ('LABEL',  1.000, 'EA',  0.0, '라벨 1매')
) AS v(child_code, quantity, unit, loss_rate_pct, memo)
JOIN items p ON p.item_code = 'PKK-2K'
JOIN items c ON c.item_code = v.child_code;

-- 포기김치 10kg (PKK-10K) BOM: PKK-2K 기준 5배 스케일
INSERT INTO bom (
    parent_item_id, child_item_id, quantity, unit,
    loss_rate_pct, effective_from, memo, created_by
)
SELECT
    p.item_id AS parent_item_id,
    c.item_id AS child_item_id,
    v.quantity,
    v.unit,
    v.loss_rate_pct,
    '2026-04-24'::DATE,
    v.memo,
    1
FROM (VALUES
    ('PBAE',   8.000, 'kg',  5.0, '절임배추 8kg/10kg'),
    ('GOCHU',  0.250, 'kg',  2.0, '고추가루 250g/10kg'),
    ('MAUL',   0.150, 'kg',  3.0, '마늘 150g/10kg'),
    ('SAENG',  0.050, 'kg',  3.0, '생강 50g/10kg'),
    ('JEOT',   0.100, 'kg',  1.0, '새우젓 100g/10kg'),
    ('PA',     0.200, 'kg', 10.0, '쪽파 200g/10kg'),
    ('YANG',   0.150, 'kg',  5.0, '양파 150g/10kg'),
    ('BOX-10K', 1.000, 'EA', 0.0, '10kg 박스 1개'),
    ('PEFILM',  1.000, 'm',  3.0, 'PE필름 1m'),
    ('LABEL',  1.000, 'EA',  0.0, '라벨 1매')
) AS v(child_code, quantity, unit, loss_rate_pct, memo)
JOIN items p ON p.item_code = 'PKK-10K'
JOIN items c ON c.item_code = v.child_code;


-- ============================================================
-- 9. 품질 기준값 (quality_standards)
-- ============================================================

-- 9-1. 배추(생) 입고검사 기준
INSERT INTO quality_standards (
    item_id, inspection_type, check_item, unit,
    min_value, max_value, warning_min, warning_max,
    is_ccp, correction_action, effective_from, created_by
)
SELECT
    i.item_id,
    v.inspection_type::inspect_type_enum,
    v.check_item,
    v.unit,
    v.min_value::NUMERIC,
    v.max_value::NUMERIC,
    v.warning_min::NUMERIC,
    v.warning_max::NUMERIC,
    v.is_ccp,
    v.correction_action,
    '2026-04-24'::DATE,
    1
FROM items i
CROSS JOIN (VALUES
    -- (inspection_type, check_item, unit, min, max, warn_min, warn_max, is_ccp, correction_action)
    ('INCOMING', 'moisture_pct',    '%',   NULL, 90.0, NULL, 88.0, FALSE, '수분 90% 초과 시 반품 또는 별도 보관 후 재검사'),
    ('INCOMING', 'temperature_c',  '°C',  0.0,  10.0, NULL,  8.0, FALSE, '10°C 초과 시 즉시 냉장 보관 또는 반품'),
    ('INCOMING', 'appearance',      NULL,  NULL, NULL, NULL, NULL, FALSE, '외관 불량(충해, 부패) 시 반품')
) AS v(inspection_type, check_item, unit, min_value, max_value, warning_min, warning_max, is_ccp, correction_action)
WHERE i.item_code = 'BAE';


-- 9-2. 포기김치 완제품 출하검사 기준 (HACCP CCP 포함)
INSERT INTO quality_standards (
    item_id, inspection_type, check_item, unit,
    min_value, max_value, warning_min, warning_max,
    is_ccp, ccp_no, correction_action, effective_from, created_by
)
SELECT
    i.item_id,
    v.inspection_type::inspect_type_enum,
    v.check_item,
    v.unit,
    v.min_value::NUMERIC,
    v.max_value::NUMERIC,
    v.warning_min::NUMERIC,
    v.warning_max::NUMERIC,
    v.is_ccp,
    v.ccp_no,
    v.correction_action,
    '2026-04-24'::DATE,
    1
FROM items i
CROSS JOIN (VALUES
    -- (inspection_type, check_item, unit, min, max, warn_min, warn_max, is_ccp, ccp_no, correction_action)
    ('OUTGOING', 'salinity_pct',    '%',   1.5,  3.0,  1.8, 2.8,  TRUE, 'CCP-1', '염도 이탈 시 출하 중단, 품질팀 검토 후 재처리 또는 폐기'),
    ('OUTGOING', 'pH',              'pH',  4.0,  5.5,  4.2, 5.2,  TRUE, 'CCP-2', 'pH 이탈 시 출하 중단, 발효 상태 재검토'),
    ('OUTGOING', 'temperature_c',  '°C',  0.0,  5.0, NULL,  4.0,  TRUE, 'CCP-3', '5°C 초과 시 즉시 냉장 조치, 원인 파악'),
    ('OUTGOING', 'coliform',       'CFU/g', 0.0, 10.0, NULL, NULL, TRUE, 'CCP-4', '대장균 검출 시 해당 LOT 전량 출하 금지 및 역추적'),
    ('OUTGOING', 'net_weight_g',    'g',   1960, 2040, 1980, 2020, FALSE, NULL,  '중량 미달 시 재포장'),
    ('OUTGOING', 'appearance',      NULL,  NULL, NULL, NULL, NULL,  FALSE, NULL,  '포장 불량, 이물 혼입 시 재검사'),
    ('PROCESS',  'salinity_pct',    '%',   1.5,  3.0,  1.8,  2.8, TRUE, 'CCP-1', '절임 공정 염도 이탈 시 조정 후 재측정'),
    ('PROCESS',  'ferment_temp_c', '°C',  0.0,  10.0, NULL,  8.0, TRUE, 'CCP-3', '발효 온도 이탈 시 온도 조정, 이탈 시간 기록')
) AS v(inspection_type, check_item, unit, min_value, max_value, warning_min, warning_max, is_ccp, ccp_no, correction_action)
WHERE i.item_code = 'PKK-2K';

-- 9-3. 깍두기 완제품 출하검사 기준
INSERT INTO quality_standards (
    item_id, inspection_type, check_item, unit,
    min_value, max_value, is_ccp, ccp_no, correction_action, effective_from, created_by
)
SELECT
    i.item_id,
    v.inspection_type::inspect_type_enum,
    v.check_item,
    v.unit,
    v.min_value,
    v.max_value,
    v.is_ccp,
    v.ccp_no,
    v.correction_action,
    '2026-04-24'::DATE,
    1
FROM items i
CROSS JOIN (VALUES
    ('OUTGOING', 'salinity_pct', '%',   1.5, 2.5, TRUE,  'CCP-1', '염도 이탈 시 출하 중단'),
    ('OUTGOING', 'pH',           'pH',  4.0, 5.0, TRUE,  'CCP-2', 'pH 이탈 시 발효 상태 재검토'),
    ('OUTGOING', 'coliform',    'CFU/g', 0.0, 10.0, TRUE, 'CCP-4', '검출 시 전량 출하 금지')
) AS v(inspection_type, check_item, unit, min_value, max_value, is_ccp, ccp_no, correction_action)
WHERE i.item_code = 'KKD';

-- 9-4. 젓갈 입고검사 기준
INSERT INTO quality_standards (
    item_id, inspection_type, check_item, unit,
    min_value, max_value, is_ccp, ccp_no, correction_action, effective_from, created_by
)
SELECT
    i.item_id,
    'INCOMING'::inspect_type_enum,
    v.check_item,
    v.unit,
    v.min_value::NUMERIC,
    v.max_value::NUMERIC,
    v.is_ccp,
    v.ccp_no,
    v.correction_action,
    '2026-04-24'::DATE,
    1
FROM items i
CROSS JOIN (VALUES
    ('salinity_pct', '%',   '20.0', '25.0', FALSE, NULL,    '염도 기준 이탈 시 반품'),
    ('appearance',   NULL,  NULL,   NULL,   FALSE, NULL,    '이취, 변색 시 반품'),
    ('coliform',    'CFU/g', '0.0', '10.0', TRUE,  'CCP-4', '대장균 검출 시 전량 반품 및 거래처 통보')
) AS v(check_item, unit, min_value, max_value, is_ccp, ccp_no, correction_action)
WHERE i.item_code = 'JEOT';


-- ============================================================
-- 완료 확인 쿼리
-- ============================================================
DO $$
DECLARE
    v_users_cnt   INTEGER;
    v_items_cnt   INTEGER;
    v_partners_cnt INTEGER;
    v_equip_cnt   INTEGER;
    v_bom_cnt     INTEGER;
    v_qstd_cnt    INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_users_cnt   FROM users;
    SELECT COUNT(*) INTO v_items_cnt   FROM items;
    SELECT COUNT(*) INTO v_partners_cnt FROM partners;
    SELECT COUNT(*) INTO v_equip_cnt   FROM equipment;
    SELECT COUNT(*) INTO v_bom_cnt     FROM bom;
    SELECT COUNT(*) INTO v_qstd_cnt    FROM quality_standards;

    RAISE NOTICE '============================================================';
    RAISE NOTICE '꽃순이김치 AI MES - V2 마스터 데이터 입력 완료';
    RAISE NOTICE '  users            : % 건', v_users_cnt;
    RAISE NOTICE '  items            : % 건 (원자재10 + 부자재5 + 완제품7)', v_items_cnt;
    RAISE NOTICE '  partners         : % 건 (구매처5 + 납품처5)', v_partners_cnt;
    RAISE NOTICE '  equipment        : % 건', v_equip_cnt;
    RAISE NOTICE '  bom              : % 건', v_bom_cnt;
    RAISE NOTICE '  quality_standards: % 건', v_qstd_cnt;
    RAISE NOTICE '============================================================';
    RAISE NOTICE '주의: 관리자 비밀번호(Admin1234!)는 운영 전 반드시 변경하세요!';
    RAISE NOTICE '============================================================';
END $$;

COMMIT;
