-- ============================================================
-- V4: Additional test data — 10+ rows per main table
-- Run: pnpm db:seed:dev  (after adding V4 to migrate list)
-- ============================================================

-- ============================================================
-- 1. users (4 existing → +6 = 10)
-- ============================================================
INSERT INTO users (username, password_hash, full_name, role, employee_no, department, haccp_trained, is_active)
VALUES
  ('inspector1@kkotsuni.com', '$2a$12$H7GAohVNiGAUWxeKDeeDR.1b7gp3p6q4UdrndLIvt2S4y2omk9fS6', '최검사',  'QUALITY_MANAGER', 'EMP-006', '품질관리팀', TRUE,  TRUE),
  ('operator2@kkotsuni.com',  '$2a$12$H7GAohVNiGAUWxeKDeeDR.1b7gp3p6q4UdrndLIvt2S4y2omk9fS6', '이작업',  'OPERATOR',        'EMP-007', '생산1팀',   TRUE,  TRUE),
  ('operator3@kkotsuni.com',  '$2a$12$H7GAohVNiGAUWxeKDeeDR.1b7gp3p6q4UdrndLIvt2S4y2omk9fS6', '장현장',  'OPERATOR',        'EMP-008', '생산2팀',   TRUE,  TRUE),
  ('maintain@kkotsuni.com',   '$2a$12$H7GAohVNiGAUWxeKDeeDR.1b7gp3p6q4UdrndLIvt2S4y2omk9fS6', '정설비',  'OPERATOR',        'EMP-009', '설비팀',    FALSE, TRUE),
  ('supervisor@kkotsuni.com', '$2a$12$H7GAohVNiGAUWxeKDeeDR.1b7gp3p6q4UdrndLIvt2S4y2omk9fS6', '한반장',  'MANAGER',         'EMP-010', '생산1팀',   TRUE,  TRUE),
  ('logistics@kkotsuni.com',  '$2a$12$H7GAohVNiGAUWxeKDeeDR.1b7gp3p6q4UdrndLIvt2S4y2omk9fS6', '오물류',  'OPERATOR',        'EMP-011', '물류팀',    FALSE, TRUE);

-- ============================================================
-- 2. equipment (6 existing → +4 = 10)
-- ============================================================
INSERT INTO equipment (equipment_code, equipment_name, equipment_type, location, manufacturer, install_date, next_inspect_dt, inspect_cycle_days, status)
VALUES
  ('SALT-03', '절임조3호',    'SALTING',   '절임실',  '강원설비(주)', '2024-06-01', '2026-06-01', 90,  'NORMAL'),
  ('MIX-02',  '양념믹서2호',  'SEASONING', '양념실',  '강원설비(주)', '2024-08-15', '2026-08-15', 90,  'MAINTENANCE'),
  ('PKG-02',  '포장기2호',    'PACKING',   '포장실',  '대경기계(주)', '2025-01-10', '2026-07-10', 180, 'NORMAL'),
  ('FERM-02', '냉장숙성고2호','FERMENT',   '숙성실',  '삼성냉동(주)', '2025-03-20', '2026-09-20', 180, 'IDLE');

-- ============================================================
-- 3. receiving (5 existing → +5 = 10)
-- ============================================================
INSERT INTO receiving (receiving_no, partner_id, receiving_date, vehicle_no, driver_name, status, received_by)
VALUES
  ('RC-20260415-001', 1, '2026-04-15', '강원12가3456', '홍길동', 'COMPLETED',  1),
  ('RC-20260416-001', 2, '2026-04-16', '강원34나5678', '김배추', 'COMPLETED',  7),
  ('RC-20260417-001', 3, '2026-04-17', '서울56다9012', '이양념', 'COMPLETED',  7),
  ('RC-20260418-001', 4, '2026-04-18', '경기78라3456', '박젓갈', 'INSPECTING', 7),
  ('RC-20260419-001', 1, '2026-04-19', '강원90마7890', '최소금', 'COMPLETED',  1);

-- ============================================================
-- 4. receiving_items for new receivings
-- ============================================================
INSERT INTO receiving_items (receiving_id, item_id, lot_no, quantity, unit, unit_price, total_amount, manufacture_dt, expiry_date)
SELECT r.receiving_id,
       v.item_id, v.lot_no, v.qty, v.unit,
       v.price, v.qty * v.price,
       v.mfg_dt::date, v.exp_dt::date
FROM (VALUES
  ('RC-20260415-001', 1::bigint,  'KK-20260415-BAE-001',   500.0::numeric, 'kg', 1200.0::numeric, '2026-04-14', '2026-05-14'),
  ('RC-20260415-001', 3,          'KK-20260415-MU-001',    200.0,          'kg',  800.0,           '2026-04-13', '2026-05-13'),
  ('RC-20260416-001', 4,          'KK-20260416-GOCHU-001', 100.0,          'kg', 8500.0,           '2026-03-01', '2027-03-01'),
  ('RC-20260416-001', 5,          'KK-20260416-MAUL-001',   80.0,          'kg', 3000.0,           '2026-04-10', '2026-10-10'),
  ('RC-20260417-001', 7,          'KK-20260417-JEOT-001',   50.0,          'kg', 5000.0,           '2026-03-15', '2027-03-15'),
  ('RC-20260417-001', 6,          'KK-20260417-SAENG-001',  30.0,          'kg', 4000.0,           '2026-04-15', '2026-07-15'),
  ('RC-20260418-001', 10,         'KK-20260418-SOGUM-001', 300.0,          'kg',  500.0,           '2025-06-01', '2028-06-01'),
  ('RC-20260418-001', 8,          'KK-20260418-PA-001',     60.0,          'kg', 2500.0,           '2026-04-17', '2026-05-17'),
  ('RC-20260419-001', 1,          'KK-20260419-BAE-001',   600.0,          'kg', 1200.0,           '2026-04-18', '2026-05-18'),
  ('RC-20260419-001', 9,          'KK-20260419-YANG-001',   80.0,          'kg', 1500.0,           '2026-04-15', '2026-05-15')
) AS v(recv_no, item_id, lot_no, qty, unit, price, mfg_dt, exp_dt)
JOIN receiving r ON r.receiving_no = v.recv_no;

-- ============================================================
-- 5. inventory for new lots
-- ============================================================
INSERT INTO inventory (lot_no, item_id, location_code, quantity, reserved_qty, unit, manufacture_dt, expiry_date, status, last_move_dt)
SELECT ri.lot_no, ri.item_id, 'STG-A',
       ri.quantity, 0, ri.unit,
       ri.manufacture_dt, ri.expiry_date,
       'NORMAL', NOW()
FROM receiving_items ri
JOIN receiving r ON r.receiving_id = ri.receiving_id
WHERE r.receiving_no IN (
  'RC-20260415-001','RC-20260416-001','RC-20260417-001',
  'RC-20260418-001','RC-20260419-001'
);

-- ============================================================
-- 6. inventory_transactions (0 existing → +10)
-- ============================================================
INSERT INTO inventory_transactions
  (tx_no, lot_no, item_id, tx_type, to_location, qty_before, qty_change, qty_after, unit, reason, worker_id, tx_dt, created_at)
SELECT
  'TX-' || TO_CHAR(r.receiving_date, 'YYYYMMDD') || '-' || LPAD(ROW_NUMBER() OVER (ORDER BY ri.recv_item_id)::text, 3, '0'),
  ri.lot_no, ri.item_id,
  'IN'::inv_tx_type_enum,
  'STG-A',
  0, ri.quantity, ri.quantity, ri.unit,
  '입고 등록',
  7,
  r.receiving_date::timestamp,
  r.receiving_date::timestamp
FROM receiving_items ri
JOIN receiving r ON r.receiving_id = ri.receiving_id
WHERE r.receiving_no IN (
  'RC-20260415-001','RC-20260416-001','RC-20260417-001',
  'RC-20260418-001','RC-20260419-001'
)
LIMIT 10;

-- ============================================================
-- 7. production_plan (5 existing → +5 = 10)
-- ============================================================
INSERT INTO production_plan (plan_no, plan_type, item_id, plan_date, planned_qty, unit, equipment_id, planned_by, status)
VALUES
  ('PP-20260416-001', 'DAILY', 16, '2026-04-16', 500.0, 'kg', 3, 5, 'COMPLETED'),
  ('PP-20260417-001', 'DAILY', 17, '2026-04-17', 300.0, 'kg', 3, 5, 'COMPLETED'),
  ('PP-20260418-001', 'DAILY', 19, '2026-04-18', 200.0, 'kg', 3, 5, 'COMPLETED'),
  ('PP-20260420-001', 'DAILY', 20, '2026-04-20', 150.0, 'kg', 3, 5, 'COMPLETED'),
  ('PP-20260423-001', 'DAILY', 16, '2026-04-23', 600.0, 'kg', 3, 5, 'IN_PROGRESS');

-- ============================================================
-- 8. production_result (4 existing → +6 = 10)
--    Covers: existing plan_id=4, and 5 new plans
-- ============================================================
INSERT INTO production_result
  (result_no, plan_id, item_id, lot_no, equipment_id, operator_id, start_dt, end_dt, planned_qty, actual_qty, defect_qty, unit)
SELECT
  'PR-' || TO_CHAR(p.plan_date, 'YYYYMMDD') || '-' || LPAD(p.plan_id::text, 3, '0'),
  p.plan_id,
  p.item_id,
  'KK-' || TO_CHAR(p.plan_date, 'YYYYMMDD') || '-' || i.item_code || '-P01',
  p.equipment_id,
  7,
  p.plan_date::timestamp + interval '08:00',
  p.plan_date::timestamp + interval '17:00',
  p.planned_qty,
  ROUND(p.planned_qty * 0.95, 0),
  ROUND(p.planned_qty * 0.015, 0),
  p.unit
FROM production_plan p
JOIN items i ON i.item_id = p.item_id
WHERE p.plan_no IN (
  'PP-20260425-001',
  'PP-20260416-001', 'PP-20260417-001',
  'PP-20260418-001', 'PP-20260420-001',
  'PP-20260423-001'
)
AND p.plan_id NOT IN (
  SELECT plan_id FROM production_result WHERE plan_id IS NOT NULL
);

-- ============================================================
-- 9. shipment (3 existing → +7 = 10)
-- ============================================================
INSERT INTO shipment (shipment_no, partner_id, shipment_date, vehicle_no, driver_name, delivery_addr, delivery_temp_c, status, shipped_by)
VALUES
  ('SH-20260410-001', 6,  '2026-04-10', '서울11가1111', '최배달', '서울시 강남구 논현동 100번지',    -2.0, 'DELIVERED', 1),
  ('SH-20260412-001', 7,  '2026-04-12', '경기22나2222', '김배달', '경기도 성남시 분당구 야탑동 1',   -2.0, 'DELIVERED', 1),
  ('SH-20260414-001', 8,  '2026-04-14', '인천33다3333', '박배달', '인천시 연수구 송도동 테크노단지1', -3.0, 'DELIVERED', 1),
  ('SH-20260416-001', 9,  '2026-04-16', '서울44라4444', '이배달', '서울시 마포구 합정동 123번지',    -2.0, 'DELIVERED', 1),
  ('SH-20260418-001', 10, '2026-04-18', '부산55마5555', '장배달', '부산시 해운대구 우동 센텀시티',   -2.0, 'SHIPPED',   1),
  ('SH-20260427-001', 6,  '2026-04-27', '서울66바6666', '한배달', '서울시 송파구 방이동 올림픽로',   -2.0, 'PLANNED',   1),
  ('SH-20260428-001', 7,  '2026-04-28', '경기77사7777', '오배달', '경기도 수원시 영통구 광교중앙로', -3.0, 'PLANNED',   1);

-- ============================================================
-- 10. shipment_items for new shipments (+10 rows)
-- ============================================================
INSERT INTO shipment_items (shipment_id, item_id, lot_no, quantity, unit, unit_price, expiry_date)
SELECT s.shipment_id, v.item_id, v.lot_no, v.qty, 'EA', v.price, v.exp_dt::date
FROM (VALUES
  ('SH-20260410-001', 16::bigint, 'KK-20260409-PKK-P01', 100.0::numeric, 8500.0::numeric, '2026-10-09'),
  ('SH-20260410-001', 17,         'KK-20260409-PKK-P02', 50.0,           8500.0,           '2026-10-09'),
  ('SH-20260412-001', 16,         'KK-20260411-PKK-P01', 150.0,          8500.0,           '2026-10-11'),
  ('SH-20260414-001', 18,         'KK-20260413-PKK-P01', 80.0,           9500.0,           '2026-10-13'),
  ('SH-20260416-001', 17,         'KK-20260415-PKK-P01', 120.0,          8500.0,           '2026-10-15'),
  ('SH-20260418-001', 16,         'KK-20260417-PKK-P01', 200.0,          8500.0,           '2026-10-17'),
  ('SH-20260418-001', 19,         'KK-20260417-KKD-P01', 60.0,           9000.0,           '2026-10-17'),
  ('SH-20260427-001', 17,         'KK-20260426-PKK-P01', 180.0,          8500.0,           '2027-04-26'),
  ('SH-20260427-001', 20,         'KK-20260426-CHONG-P01',90.0,          9500.0,           '2027-04-26'),
  ('SH-20260428-001', 16,         'KK-20260427-PKK-P01', 250.0,          8500.0,           '2027-04-27')
) AS v(ship_no, item_id, lot_no, qty, price, exp_dt)
JOIN shipment s ON s.shipment_no = v.ship_no;

-- ============================================================
-- 11. anomaly_log (0 existing → +10)
-- ============================================================
INSERT INTO anomaly_log
  (detected_at, anomaly_type, severity, equipment_id, item_id, lot_no,
   title, description, ai_model, confidence_score, sensor_data, suggested_action, status)
VALUES
  (NOW()-interval '6 days',     'SENSOR',    'HIGH',     1, NULL, NULL,
   '절임조1호 온도 이상',
   '절임 온도 설정값(18°C) 초과 — 현재 22.3°C 감지',
   'temp-anomaly-v2', 0.9234, '{"temp":22.3,"target":18,"unit":"C"}',
   '즉시 냉각 조치 및 절임조 온도센서 점검', 'RESOLVED'),

  (NOW()-interval '5 days 4 hours', 'QUALITY', 'CRITICAL', NULL, 4, 'KK-20260420-GOCHU-001',
   '고추가루 LOT 이물질 의심',
   'LOT KK-20260420-GOCHU-001 비전검사에서 이물질 가능성 감지 (신뢰도 88%)',
   'visual-inspect-v1', 0.8812, '{"defect_score":0.88,"region":"center"}',
   '해당 LOT 격리 후 전수 수작업 재검사', 'RESOLVED'),

  (NOW()-interval '4 days',     'EQUIPMENT', 'MEDIUM',   4, NULL, NULL,
   '포장기1호 진동값 허용치 초과',
   '베어링 마모 의심 — 진동 RMS 4.2mm/s (허용 3.0mm/s)',
   'vibration-v1', 0.7650, '{"vibration_rms":4.2,"limit":3.0,"unit":"mm/s"}',
   '예방 정비 일정 조기 실시 및 베어링 교체 검토', 'ACKNOWLEDGED'),

  (NOW()-interval '3 days 6 hours', 'SENSOR', 'LOW', 5, NULL, NULL,
   '냉장숙성고1호 습도 경고',
   '숙성 구역 상대습도 96.2% — 상한 기준(95%) 초과',
   'humidity-v1', 0.6823, '{"humidity":96.2,"limit":95,"unit":"%"}',
   '제습 장치 가동 및 문틈 밀폐 상태 점검', 'RESOLVED'),

  (NOW()-interval '2 days 8 hours', 'PROCESS', 'HIGH', 3, 16, 'KK-20260423-PKK-P01',
   '양념믹서 배합비 편차 감지',
   '고추가루 투입량 표준 레시피 대비 +8% 초과 — 2.16kg (기준 2.0kg)',
   'recipe-monitor-v2', 0.9100, '{"gochu_actual":2.16,"gochu_target":2.0,"deviation_pct":8}',
   '배합 담당자 확인 후 해당 LOT 샘플링 관능검사', 'ACKNOWLEDGED'),

  (NOW()-interval '1 day 2 hours', 'HACCP', 'CRITICAL', NULL, NULL, NULL,
   'CCP1 모니터링 포인트 기준 초과',
   '절임 온도 CCP1 일시 기준 초과 (20.1°C / 기준 ≤18°C) — 15분 지속',
   'haccp-monitor-v1', 0.9876, '{"ccp":"CCP1","value":20.1,"limit":18,"duration_min":15}',
   'HACCP 일탈 기록서 작성 및 시정 조치 이행', 'ACTIVE'),

  (NOW()-interval '18 hours', 'SENSOR', 'MEDIUM', 2, NULL, NULL,
   '절임조2호 pH 이상값 감지',
   'pH 센서값 4.9 — 정상 범위(4.2~4.8) 상한 초과',
   'ph-sensor-v2', 0.8432, '{"ph":4.9,"min":4.2,"max":4.8}',
   'pH 재측정 및 센서 2점 캘리브레이션 실시', 'ACTIVE'),

  (NOW()-interval '10 hours', 'QUALITY', 'MEDIUM', NULL, 17, 'KK-20260424-PKK-P02',
   '완제품 염도 상한 근접 경고',
   '포기김치 5kg LOT 염도 2.92% — 상한 기준(3.0%) 92% 도달',
   'salinity-v2', 0.7234, '{"salinity":2.92,"max":3.0,"proximity_pct":97}',
   '차기 배치 소금 투입량 3% 감소 조정', 'ACTIVE'),

  (NOW()-interval '3 hours', 'EQUIPMENT', 'LOW', 6, NULL, NULL,
   '냉장창고A 도어 장시간 개방 감지',
   '업무 시간 외(21:30) 냉장창고A 도어 12분 이상 개방 — 온도 +1.8°C 상승',
   'door-sensor-v1', 0.9910, '{"duration_min":12,"temp_rise":1.8}',
   '보안 담당자 확인 및 창고 온도 재확인', 'ACKNOWLEDGED'),

  (NOW()-interval '40 minutes', 'PROCESS', 'HIGH', 3, 19, 'KK-20260425-KKD-P01',
   '깍두기 생산 실적 달성률 미달',
   '계획 대비 실적 달성률 78% — 기준치(90%) 이하. 원인: 무 절임 불균일',
   'production-monitor-v1', 0.8567, '{"achievement_pct":78,"target_pct":90,"cause":"절임불균일"}',
   '생산 라인 병목 구간 파악 및 절임조 교반 속도 조정', 'ACTIVE');

-- ============================================================
-- 결과 확인
-- ============================================================
SELECT
  tbl,
  cnt
FROM (
  SELECT 'users'                 AS tbl, COUNT(*)::int AS cnt FROM users WHERE is_deleted = false
  UNION ALL SELECT 'equipment',         COUNT(*) FROM equipment WHERE is_deleted = false
  UNION ALL SELECT 'receiving',         COUNT(*) FROM receiving WHERE is_deleted = false
  UNION ALL SELECT 'receiving_items',   COUNT(*) FROM receiving_items
  UNION ALL SELECT 'inventory',         COUNT(*) FROM inventory WHERE is_deleted = false
  UNION ALL SELECT 'inv_transactions',  COUNT(*) FROM inventory_transactions
  UNION ALL SELECT 'production_plan',   COUNT(*) FROM production_plan WHERE is_deleted = false
  UNION ALL SELECT 'production_result', COUNT(*) FROM production_result WHERE is_deleted = false
  UNION ALL SELECT 'shipment',          COUNT(*) FROM shipment WHERE is_deleted = false
  UNION ALL SELECT 'shipment_items',    COUNT(*) FROM shipment_items
  UNION ALL SELECT 'anomaly_log',       COUNT(*) FROM anomaly_log WHERE is_deleted = false
) t
ORDER BY tbl;
