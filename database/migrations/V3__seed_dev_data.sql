-- ============================================================
-- 꽃순이김치 AI MES - 개발용 더미 트랜잭션 데이터
-- Version   : V3
-- Date      : 2026-04-25
-- Target    : 개발 환경 전용 (production 적용 금지)
-- ============================================================
-- 데이터 구성:
--   1. 추가 사용자 계정 3명
--   2. 입고 헤더 5건 + 입고 라인 10건
--   3. 검사 이력 10건 (합격 7, 불합격 2, 조건부 1)
--   4. 재고 LOT 8건 (합격 LOT)
--   5. 생산계획 5건 + 생산실적 4건
--   6. 완제품 재고 4건
--   7. 출하 헤더 3건 + 출하 라인 5건
-- ============================================================

BEGIN;

-- ============================================================
-- 1. 추가 사용자 계정
-- ============================================================
INSERT INTO users (username, password_hash, full_name, role, employee_no, department, haccp_trained, is_active)
VALUES
  ('manager@kkotsuni.com',
   '$2a$12$H7GAohVNiGAUWxeKDeeDR.1b7gp3p6q4UdrndLIvt2S4y2omk9fS6',
   '김공장', 'MANAGER', 'EMP-002', '생산관리팀', TRUE, TRUE),
  ('quality@kkotsuni.com',
   '$2a$12$H7GAohVNiGAUWxeKDeeDR.1b7gp3p6q4UdrndLIvt2S4y2omk9fS6',
   '이품질', 'QUALITY_MANAGER', 'EMP-003', '품질관리팀', TRUE, TRUE),
  ('operator@kkotsuni.com',
   '$2a$12$H7GAohVNiGAUWxeKDeeDR.1b7gp3p6q4UdrndLIvt2S4y2omk9fS6',
   '박현장', 'OPERATOR', 'EMP-004', '생산팀', TRUE, TRUE)
ON CONFLICT (username) DO NOTHING;


-- ============================================================
-- 2. 입고 헤더 (receiving)
-- ============================================================
INSERT INTO receiving (receiving_no, partner_id, receiving_date, status, received_by, created_at, updated_at)
SELECT
  v.receiving_no,
  p.partner_id,
  v.receiving_date::DATE,
  v.status::recv_status_enum,
  1,
  v.receiving_date::TIMESTAMP,
  v.receiving_date::TIMESTAMP
FROM (VALUES
  ('RC-20260421-001', 'VND-001', '2026-04-21', 'COMPLETED'),
  ('RC-20260422-001', 'VND-002', '2026-04-22', 'COMPLETED'),
  ('RC-20260422-002', 'VND-003', '2026-04-22', 'COMPLETED'),
  ('RC-20260423-001', 'VND-004', '2026-04-23', 'COMPLETED'),
  ('RC-20260424-001', 'VND-001', '2026-04-24', 'COMPLETED')
) AS v(receiving_no, partner_code, receiving_date, status)
JOIN partners p ON p.partner_code = v.partner_code
ON CONFLICT (receiving_no) DO NOTHING;


-- ============================================================
-- 3. 입고 라인 (receiving_items)
-- ============================================================
INSERT INTO receiving_items (receiving_id, item_id, lot_no, quantity, unit, unit_price, manufacture_dt, expiry_date, created_at, updated_at)
SELECT
  r.receiving_id,
  i.item_id,
  v.lot_no,
  v.quantity,
  i.unit,
  v.unit_price,
  v.manufacture_dt::DATE,
  v.expiry_date::DATE,
  v.recv_date::TIMESTAMP,
  v.recv_date::TIMESTAMP
FROM (VALUES
  ('RC-20260421-001', 'BAE',   'KK-20260421-BAE-001',   500.0, 1200, '2026-04-20', '2026-05-20', '2026-04-21'),
  ('RC-20260421-001', 'MU',    'KK-20260421-MU-001',    200.0,  800, '2026-04-20', '2026-05-20', '2026-04-21'),
  ('RC-20260422-001', 'GOCHU', 'KK-20260422-GOCHU-001',  50.0, 8000, '2026-03-01', '2026-09-01', '2026-04-22'),
  ('RC-20260422-002', 'JEOT',  'KK-20260422-JEOT-001',   30.0, 5000, '2026-02-01', '2026-08-01', '2026-04-22'),
  ('RC-20260422-002', 'JEOT',  'KK-20260422-JEOT-002',   20.0, 5000, '2026-02-15', '2026-08-15', '2026-04-22'),
  ('RC-20260423-001', 'SOGUM', 'KK-20260423-SOGUM-001', 100.0,  600, '2026-01-01', '2027-01-01', '2026-04-23'),
  ('RC-20260423-001', 'SOGUM', 'KK-20260423-SOGUM-002', 150.0,  600, '2026-01-15', '2027-01-15', '2026-04-23'),
  ('RC-20260424-001', 'BAE',   'KK-20260424-BAE-001',   600.0, 1200, '2026-04-23', '2026-05-23', '2026-04-24'),
  ('RC-20260424-001', 'BAE',   'KK-20260424-BAE-002',   400.0, 1200, '2026-04-23', '2026-05-23', '2026-04-24'),
  ('RC-20260424-001', 'MAUL',  'KK-20260424-MAUL-001',   80.0, 3000, '2026-04-20', '2026-10-20', '2026-04-24')
) AS v(receiving_no, item_code, lot_no, quantity, unit_price, manufacture_dt, expiry_date, recv_date)
JOIN receiving r ON r.receiving_no = v.receiving_no
JOIN items     i ON i.item_code    = v.item_code
ON CONFLICT (lot_no) DO NOTHING;


-- ============================================================
-- 4. 검사 이력 (inspection)
-- ============================================================
INSERT INTO inspection (
  inspection_no, inspection_type, ref_table, ref_id,
  item_id, lot_no, inspect_date, inspector_id,
  haccp_items, overall_result, fail_reason,
  created_at, updated_at
)
SELECT
  v.inspection_no,
  'INCOMING'::inspect_type_enum,
  'receiving_items',
  ri.recv_item_id,
  ri.item_id,
  v.lot_no,
  v.inspect_date::TIMESTAMP,
  (SELECT user_id FROM users WHERE username = 'quality@kkotsuni.com'),
  v.haccp_items::JSONB,
  v.overall_result::inspect_result_enum,
  v.fail_reason,
  v.inspect_date::TIMESTAMP,
  v.inspect_date::TIMESTAMP
FROM (VALUES
  ('INSP-20260421-001', 'KK-20260421-BAE-001',   '2026-04-21',
   '{"version":"1.0","items":[{"check_item":"moisture_pct","measured_value":88.5,"result":"PASS"},{"check_item":"appearance","measured_value":null,"result":"PASS","note":"신선도 양호"}]}',
   'PASS', NULL),
  ('INSP-20260421-002', 'KK-20260421-MU-001',    '2026-04-21',
   '{"version":"1.0","items":[{"check_item":"weight_kg","measured_value":199.5,"result":"PASS"},{"check_item":"appearance","measured_value":null,"result":"PASS","note":"외관 양호"}]}',
   'PASS', NULL),
  ('INSP-20260422-001', 'KK-20260422-GOCHU-001', '2026-04-22',
   '{"version":"1.0","items":[{"check_item":"moisture_pct","measured_value":11.2,"result":"PASS"},{"check_item":"color","measured_value":null,"result":"PASS"}]}',
   'PASS', NULL),
  ('INSP-20260422-002', 'KK-20260422-JEOT-001',  '2026-04-22',
   '{"version":"1.0","items":[{"check_item":"salinity_pct","measured_value":22.5,"result":"PASS","is_ccp":true,"ccp_no":"CCP-1"}]}',
   'PASS', NULL),
  ('INSP-20260422-003', 'KK-20260422-JEOT-002',  '2026-04-22',
   '{"version":"1.0","items":[{"check_item":"salinity_pct","measured_value":18.2,"result":"FAIL","is_ccp":true,"ccp_no":"CCP-1","std_min":20,"std_max":25}]}',
   'FAIL', '젓갈 염도 기준 미달 (18.2% < 20%)'),
  ('INSP-20260423-001', 'KK-20260423-SOGUM-001', '2026-04-23',
   '{"version":"1.0","items":[{"check_item":"purity_pct","measured_value":86.0,"result":"PASS"}]}',
   'PASS', NULL),
  ('INSP-20260423-002', 'KK-20260423-SOGUM-002', '2026-04-23',
   '{"version":"1.0","items":[{"check_item":"purity_pct","measured_value":83.5,"result":"FAIL","std_min":85}]}',
   'CONDITIONAL', '순도 83.5% (기준 85% 미달) — 품질책임자 조건부 승인'),
  ('INSP-20260424-001', 'KK-20260424-BAE-001',   '2026-04-24',
   '{"version":"1.0","items":[{"check_item":"moisture_pct","measured_value":89.2,"result":"PASS"},{"check_item":"appearance","measured_value":null,"result":"PASS"}]}',
   'PASS', NULL),
  ('INSP-20260424-002', 'KK-20260424-BAE-002',   '2026-04-24',
   '{"version":"1.0","items":[{"check_item":"moisture_pct","measured_value":91.5,"result":"FAIL","std_max":90}]}',
   'FAIL', '배추 수분 함량 초과 (91.5% > 90%)'),
  ('INSP-20260424-003', 'KK-20260424-MAUL-001',  '2026-04-24',
   '{"version":"1.0","items":[{"check_item":"appearance","measured_value":null,"result":"PASS","note":"깐마늘 청결 양호"}]}',
   'PASS', NULL)
) AS v(inspection_no, lot_no, inspect_date, haccp_items, overall_result, fail_reason)
JOIN receiving_items ri ON ri.lot_no = v.lot_no
ON CONFLICT (inspection_no) DO NOTHING;


-- ============================================================
-- 5. 재고 (inventory) — 합격/조건부합격 LOT만
-- ============================================================
INSERT INTO inventory (lot_no, item_id, location_code, quantity, reserved_qty, unit, manufacture_dt, expiry_date, status, last_move_dt, created_at, updated_at)
SELECT
  ri.lot_no,
  ri.item_id,
  'STG-A',
  ri.quantity,
  v.reserved_qty,
  ri.unit,
  ri.manufacture_dt,
  ri.expiry_date,
  v.status::inv_status_enum,
  ri.created_at,
  ri.created_at,
  ri.created_at
FROM (VALUES
  ('KK-20260421-BAE-001',   0.0,  'NORMAL'),
  ('KK-20260421-MU-001',    0.0,  'NORMAL'),
  ('KK-20260422-GOCHU-001', 0.0,  'NORMAL'),
  ('KK-20260422-JEOT-001',  30.0, 'RESERVED'),
  ('KK-20260423-SOGUM-001', 0.0,  'NORMAL'),
  ('KK-20260423-SOGUM-002', 0.0,  'NORMAL'),
  ('KK-20260424-BAE-001',   0.0,  'NORMAL'),
  ('KK-20260424-MAUL-001',  0.0,  'NORMAL')
) AS v(lot_no, reserved_qty, status)
JOIN receiving_items ri ON ri.lot_no = v.lot_no
ON CONFLICT (lot_no, location_code) DO NOTHING;


-- ============================================================
-- 6. 생산계획 (production_plan)
-- ============================================================
INSERT INTO production_plan (
  plan_no, plan_type, plan_date, item_id,
  planned_qty, unit, equipment_id, status,
  planned_by, created_at, updated_at
)
SELECT
  v.plan_no,
  'DAILY'::plan_type_enum,
  v.plan_date::DATE,
  i.item_id,
  v.planned_qty,
  'EA',
  (SELECT equipment_id FROM equipment WHERE equipment_code = 'PKG-01'),
  v.status::plan_status_enum,
  (SELECT user_id FROM users WHERE username = 'manager@kkotsuni.com'),
  v.plan_date::TIMESTAMP,
  v.plan_date::TIMESTAMP
FROM (VALUES
  ('PP-20260421-001', '2026-04-21', 'PKK-2K',  200, 'COMPLETED'),
  ('PP-20260422-001', '2026-04-22', 'PKK-2K',  180, 'COMPLETED'),
  ('PP-20260422-002', '2026-04-22', 'KKD',     100, 'COMPLETED'),
  ('PP-20260424-001', '2026-04-24', 'PKK-2K',  220, 'IN_PROGRESS'),
  ('PP-20260425-001', '2026-04-25', 'PKK-5K',   80, 'CONFIRMED')
) AS v(plan_no, plan_date, item_code, planned_qty, status)
JOIN items i ON i.item_code = v.item_code
ON CONFLICT (plan_no) DO NOTHING;


-- ============================================================
-- 7. 생산실적 (production_result)
-- ============================================================
INSERT INTO production_result (
  result_no, plan_id, item_id,
  lot_no, actual_qty, defect_qty, unit,
  start_dt, end_dt,
  operator_id, created_at, updated_at
)
SELECT
  v.result_no,
  pp.plan_id,
  i.item_id,
  v.lot_no,
  v.actual_qty,
  v.defect_qty,
  'EA',
  v.start_dt::TIMESTAMP,
  v.end_dt::TIMESTAMP,
  (SELECT user_id FROM users WHERE username = 'operator@kkotsuni.com'),
  v.start_dt::TIMESTAMP,
  v.end_dt::TIMESTAMP
FROM (VALUES
  ('PR-20260421-001', 'PP-20260421-001', 'PKK-2K', 'KK-20260421-PKK-001', 196, 4, '2026-04-21 09:00', '2026-04-21 17:00'),
  ('PR-20260422-001', 'PP-20260422-001', 'PKK-2K', 'KK-20260422-PKK-001', 175, 5, '2026-04-22 09:00', '2026-04-22 16:30'),
  ('PR-20260422-002', 'PP-20260422-002', 'KKD',    'KK-20260422-KKD-001',  98, 2, '2026-04-22 09:00', '2026-04-22 14:00'),
  ('PR-20260424-001', 'PP-20260424-001', 'PKK-2K', 'KK-20260424-PKK-001', 110, 3, '2026-04-24 09:00', '2026-04-24 13:00')
) AS v(result_no, plan_no, item_code, lot_no, actual_qty, defect_qty, start_dt, end_dt)
JOIN production_plan pp ON pp.plan_no = v.plan_no
JOIN items           i  ON i.item_code = v.item_code
ON CONFLICT (result_no) DO NOTHING;


-- ============================================================
-- 8. 완제품 재고 (inventory — 생산완료 LOT)
-- ============================================================
INSERT INTO inventory (lot_no, item_id, location_code, quantity, unit, manufacture_dt, expiry_date, status, last_move_dt, created_at, updated_at)
SELECT
  pr.lot_no,
  pr.item_id,
  'FERM-01',
  pr.actual_qty - pr.defect_qty,
  'EA',
  pr.start_dt::DATE,
  pr.start_dt::DATE + i.shelf_life_days,
  'NORMAL'::inv_status_enum,
  pr.end_dt,
  pr.end_dt,
  pr.end_dt
FROM production_result pr
JOIN items i ON i.item_id = pr.item_id
ON CONFLICT (lot_no, location_code) DO NOTHING;


-- ============================================================
-- 9. 출하 헤더 (shipment)
-- ============================================================
INSERT INTO shipment (
  shipment_no, partner_id, shipment_date, status,
  shipped_by, created_at, updated_at
)
SELECT
  v.shipment_no,
  p.partner_id,
  v.shipment_date::DATE,
  v.status::ship_status_enum,
  (SELECT user_id FROM users WHERE username = 'manager@kkotsuni.com'),
  v.shipment_date::TIMESTAMP,
  v.shipment_date::TIMESTAMP
FROM (VALUES
  ('SH-20260422-001', 'CST-001', '2026-04-22', 'SHIPPED'),
  ('SH-20260423-001', 'CST-002', '2026-04-23', 'SHIPPED'),
  ('SH-20260425-001', 'CST-003', '2026-04-25', 'PLANNED')
) AS v(shipment_no, partner_code, shipment_date, status)
JOIN partners p ON p.partner_code = v.partner_code
ON CONFLICT (shipment_no) DO NOTHING;


-- ============================================================
-- 10. 출하 라인 (shipment_items)
-- ============================================================
INSERT INTO shipment_items (
  shipment_id, item_id, lot_no, quantity, unit, unit_price,
  created_at, updated_at
)
SELECT
  s.shipment_id,
  i.item_id,
  v.lot_no,
  v.quantity,
  'EA',
  v.unit_price,
  s.created_at,
  s.updated_at
FROM (VALUES
  ('SH-20260422-001', 'PKK-2K', 'KK-20260421-PKK-001', 100, 8500),
  ('SH-20260422-001', 'KKD',    'KK-20260422-KKD-001',  50, 7000),
  ('SH-20260423-001', 'PKK-2K', 'KK-20260422-PKK-001', 120, 8500),
  ('SH-20260425-001', 'PKK-2K', 'KK-20260424-PKK-001',  80, 8500),
  ('SH-20260425-001', 'KKD',    'KK-20260422-KKD-001',  30, 7000)
) AS v(shipment_no, item_code, lot_no, quantity, unit_price)
JOIN shipment s ON s.shipment_no = v.shipment_no
JOIN items    i ON i.item_code   = v.item_code;

COMMIT;

-- 결과 확인
SELECT 'users'              AS tbl, COUNT(*) AS cnt FROM users
UNION ALL SELECT 'receiving',        COUNT(*) FROM receiving
UNION ALL SELECT 'receiving_items',  COUNT(*) FROM receiving_items
UNION ALL SELECT 'inspection',       COUNT(*) FROM inspection
UNION ALL SELECT 'inventory',        COUNT(*) FROM inventory
UNION ALL SELECT 'production_plan',  COUNT(*) FROM production_plan
UNION ALL SELECT 'production_result',COUNT(*) FROM production_result
UNION ALL SELECT 'shipment',         COUNT(*) FROM shipment
UNION ALL SELECT 'shipment_items',   COUNT(*) FROM shipment_items
ORDER BY tbl;
