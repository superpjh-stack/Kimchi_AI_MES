// ─── Auth & Users ────────────────────────────────────────────────────────────

// DB user_role_enum: EXECUTIVE | MANAGER | QUALITY_MANAGER | OPERATOR
export type UserRole = 'EXECUTIVE' | 'MANAGER' | 'QUALITY_MANAGER' | 'OPERATOR';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string;
  isActive?: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Common ───────────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
}

// ─── Master Data ──────────────────────────────────────────────────────────────

export type ItemType = 'RAW_MATERIAL' | 'SUB_MATERIAL' | 'FINISHED_GOOD' | 'PACKAGING';
export type ItemUnit = 'KG' | 'G' | 'L' | 'ML' | 'EA' | 'BOX' | 'PACK';

export interface Item {
  id: string;
  code: string;
  name: string;
  nameKo: string;
  type: ItemType;
  unit: ItemUnit;
  standardPrice: number;
  minStock: number;
  maxStock: number;
  shelfLifeDays: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PartnerType = 'SUPPLIER' | 'CUSTOMER' | 'BOTH';

export interface Partner {
  id: string;
  code: string;
  name: string;
  type: PartnerType;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type EquipmentStatus = 'RUNNING' | 'IDLE' | 'MAINTENANCE' | 'ERROR';

export interface Equipment {
  id: string;
  code: string;
  name: string;
  location: string;
  status: EquipmentStatus;
  lastMaintenanceAt?: string;
  sensors: Sensor[];
  createdAt: string;
  updatedAt: string;
}

export interface Sensor {
  id: string;
  equipmentId: string;
  type: 'TEMPERATURE' | 'PH' | 'HUMIDITY' | 'PRESSURE' | 'SALINITY';
  name: string;
  unit: string;
  minNormal: number;
  maxNormal: number;
  lastValue?: number;
  lastReadAt?: string;
}

// ─── Incoming Inspection ──────────────────────────────────────────────────────

export type ReceivingStatus = 'PENDING' | 'INSPECTING' | 'ACCEPTED' | 'REJECTED';

export interface ReceivingOrder {
  id: string;
  orderNumber: string;
  partnerId: string;
  partner: Partner;
  status: ReceivingStatus;
  scheduledDate: string;
  receivedDate?: string;
  items: ReceivingOrderItem[];
  inspections: IncomingInspection[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReceivingOrderItem {
  id: string;
  receivingOrderId: string;
  itemId: string;
  item: Item;
  orderedQty: number;
  receivedQty: number;
  lotNumber?: string;
  expiryDate?: string;
}

export type InspectionResult = 'PENDING' | 'PASS' | 'FAIL' | 'CONDITIONAL';

export interface IncomingInspection {
  id: string;
  receivingOrderId: string;
  receivingOrderItemId: string;
  inspectorId: string;
  inspector: User;
  result: InspectionResult;
  appearanceCheck: boolean;
  smellCheck: boolean;
  quantityCheck: boolean;
  phValue?: number;
  salinityValue?: number;
  temperatureValue?: number;
  notes?: string;
  inspectedAt: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Inventory ────────────────────────────────────────────────────────────────

export type StockStatus = 'NORMAL' | 'LOW' | 'CRITICAL' | 'OUT_OF_STOCK' | 'EXCESS';

export interface Inventory {
  id: string;
  itemId: string;
  item: Item;
  lotNumber: string;
  currentQty: number;
  availableQty: number;
  reservedQty: number;
  expiryDate: string;
  receivedDate: string;
  status: StockStatus;
  location?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventorySummary {
  itemId: string;
  item: Item;
  totalLots: number;
  totalQty: number;
  availableQty: number;
  nearestExpiry?: string;
  status: StockStatus;
}

export interface StockAdjustment {
  inventoryId: string;
  adjustmentType: 'ADD' | 'SUBTRACT' | 'CORRECTION';
  quantity: number;
  reason: string;
  adjustedBy: string;
}

// ─── Production ───────────────────────────────────────────────────────────────

export type PlanStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface ProductionPlan {
  id: string;
  planNumber: string;
  itemId: string;
  item: Item;
  plannedQty: number;
  plannedDate: string;
  assignedOperatorId: string;
  assignedOperator: User;
  status: PlanStatus;
  notes?: string;
  bom: BomItem[];
  createdAt: string;
  updatedAt: string;
}

export interface BomItem {
  itemId: string;
  item: Item;
  requiredQty: number;
  unit: ItemUnit;
}

export interface ProductionResult {
  id: string;
  resultNumber: string;
  productionPlanId: string;
  productionPlan: ProductionPlan;
  actualQty: number;
  goodQty: number;
  defectQty: number;
  lotNumber: string;
  producedAt: string;
  operatorId: string;
  operator: User;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Quality Inspection ───────────────────────────────────────────────────────

export type QualityResult = 'PASS' | 'FAIL' | 'CONDITIONAL';
export type InspectionType = 'INCOMING' | 'IN_PROCESS' | 'FINAL' | 'HACCP';

export interface QualityInspection {
  id: string;
  inspectionId: string;
  lotNumber: string;
  productionResultId?: string;
  inspectionType: InspectionType;
  inspectorId: string;
  inspector: User;
  phValue?: number;
  salinityValue?: number;
  temperatureValue?: number;
  colorScore?: number;
  tasteScore?: number;
  textureScore?: number;
  microbiologyResult?: string;
  overallResult: QualityResult;
  inspectedAt: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type CcpStatus = 'COMPLIANT' | 'DEVIATION' | 'CRITICAL_DEVIATION';

export interface HaccpCcp {
  id: string;
  ccpCode: string;
  name: string;
  criticalLimit: string;
  monitoringFrequency: string;
  lastInspectedAt?: string;
  lastValue?: number;
  status: CcpStatus;
  complianceRate: number;
}

// ─── Shipment ─────────────────────────────────────────────────────────────────

export type ShipmentStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'CANCELLED';

export interface Shipment {
  id: string;
  shipmentNumber: string;
  partnerId: string;
  partner: Partner;
  status: ShipmentStatus;
  scheduledDate: string;
  shippedDate?: string;
  items: ShipmentItem[];
  totalAmount: number;
  confirmedBy?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShipmentItem {
  id: string;
  shipmentId: string;
  itemId: string;
  item: Item;
  orderedQty: number;
  shippedQty: number;
  lotNumber?: string;
  unitPrice: number;
  totalPrice: number;
}

// ─── AI & Anomaly Detection ───────────────────────────────────────────────────

export type AnomalySeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AnomalyStatus = 'DETECTED' | 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED' | 'FALSE_POSITIVE';

export interface Anomaly {
  id: string;
  equipmentId: string;
  equipment: Equipment;
  sensorId: string;
  sensor: Sensor;
  severity: AnomalySeverity;
  status: AnomalyStatus;
  detectedValue: number;
  expectedRange: { min: number; max: number };
  anomalyScore: number;
  description: string;
  detectedAt: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface SensorReading {
  equipmentId: string;
  sensorId: string;
  value: number;
  unit: string;
  timestamp: string;
  isAnomaly: boolean;
  anomalyScore: number;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardKpi {
  todayProduction: {
    value: number;
    unit: string;
    trend: number;
    previousValue: number;
  };
  qualityPassRate: {
    value: number;
    trend: number;
    previousValue: number;
  };
  anomalyCount: {
    value: number;
    trend: number;
    criticalCount: number;
  };
  lowStockCount: {
    value: number;
    items: string[];
  };
}

export interface ProductionTrendPoint {
  date: string;
  planned: number;
  actual: number;
  goodQty: number;
}

export interface AnomalyTimelinePoint {
  timestamp: string;
  count: number;
  severity: AnomalySeverity;
  equipmentName: string;
}

export interface InventoryComposition {
  name: string;
  type: ItemType;
  value: number;
  percentage: number;
}

// ─── Reports ──────────────────────────────────────────────────────────────────

export interface DailyReport {
  date: string;
  production: {
    totalPlanned: number;
    totalActual: number;
    achievementRate: number;
    defectRate: number;
  };
  quality: {
    totalInspected: number;
    passCount: number;
    failCount: number;
    passRate: number;
  };
  inventory: {
    receivedItems: number;
    shippedItems: number;
    adjustments: number;
  };
  anomalies: {
    detected: number;
    resolved: number;
    critical: number;
  };
}

export interface MonthlyReport {
  month: string;
  year: number;
  totalProduction: number;
  avgQualityPassRate: number;
  totalShipments: number;
  totalAnomalies: number;
  topItems: Array<{ name: string; quantity: number }>;
  weeklyBreakdown: Array<{ week: number; production: number; quality: number }>;
}

// ─── Fermentation ─────────────────────────────────────────────────────────────

export type FermentationStatus = 'ACTIVE' | 'COMPLETED' | 'FAILED' | 'PAUSED';
export type FermentationPhase = 'SALTING' | 'MIXING' | 'FERMENTING' | 'COMPLETED' | 'FAILED';

export interface FermentationLot {
  id: string;
  lotNumber: string;
  itemId: string;
  item: Item;
  startDate: string;
  expectedEndDate: string;
  actualEndDate?: string;
  currentPhase: FermentationPhase;
  temperature?: number;
  phLevel?: number;
  salinityLevel?: number;
  batchSizeKg: number;
  locationId?: string;
  notes?: string;
  status: FermentationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FermentationSensorReading {
  id: string;
  lotId: string;
  sensorType: 'TEMPERATURE' | 'PH' | 'SALINITY' | 'HUMIDITY';
  value: number;
  unit: string;
  readAt: string;
  isAnomaly: boolean;
  threshold?: number;
}

export interface FermentationScheduleItem {
  lotId: string;
  lotNumber: string;
  phase: FermentationPhase;
  startDate: string;
  endDate: string;
  status: FermentationStatus;
}

// ─── Admin / System ───────────────────────────────────────────────────────────

export interface SystemLog {
  id: string;
  userId?: string;
  user?: User;
  action: string;
  resource: string;
  detail?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface NotificationSetting {
  id: string;
  eventType: string;
  threshold?: number;
  recipients: string[];
  isActive: boolean;
}

// ─── Master Data Extensions ───────────────────────────────────────────────────

export type ProcessType = 'PRODUCTION' | 'QUALITY' | 'FERMENTATION' | 'LOGISTICS';

export interface ProcessCode {
  id: string;
  code: string;
  name: string;
  description?: string;
  processType: ProcessType;
  sequence: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UnitMaster {
  id: string;
  code: string;
  name: string;
  symbol: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── KPI ──────────────────────────────────────────────────────────────────────

export interface ProductionKpiData {
  date: string;
  plannedQty: number;
  actualQty: number;
  achievementRate: number;
  oeeRate: number;
  defectRate: number;
  productionCount: number;
}

export interface QualityKpiData {
  date: string;
  inspectionCount: number;
  passCount: number;
  failCount: number;
  passRate: number;
  defectTypes: Record<string, number>;
}

export interface KpiGoal {
  id: string;
  metric: string;
  metricLabel: string;
  target: number;
  unit: string;
  period: 'daily' | 'weekly' | 'monthly';
  startDate: string;
  endDate: string;
  currentValue?: number;
  achievementRate?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── AI Agent ─────────────────────────────────────────────────────────────────
// Note: AnomalySeverity and AnomalyStatus are already declared above (Anomaly section).
// AnomalyLog reuses them.

export interface AnomalyLog {
  id: string;
  equipmentId: string;
  equipment: Equipment;
  sensorType: string;
  detectedValue: number;
  threshold: number;
  severity: AnomalySeverity;
  status: AnomalyStatus;
  detectedAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface QualityPrediction {
  id: string;
  lotId: string;
  lotNumber: string;
  predictedGrade: 'A' | 'B' | 'C' | 'FAIL';
  confidence: number;
  factors: string[];
  predictedAt: string;
  actualGrade?: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  context?: string;
  createdAt: string;
}

export interface AiAgentLog {
  id: string;
  agentType: 'anomaly' | 'quality' | 'production' | 'chat';
  action: string;
  inputSummary?: string;
  outputSummary?: string;
  processingTimeMs?: number;
  status: 'SUCCESS' | 'FAILURE' | 'PENDING';
  createdAt: string;
}

// ─── Data Hub ─────────────────────────────────────────────────────────────────

export interface ApiIntegration {
  id: string;
  name: string;
  type: 'ERP' | 'IOT' | 'EXTERNAL' | 'INFLUXDB';
  endpoint: string;
  status: 'CONNECTED' | 'ERROR' | 'PENDING' | 'DISABLED';
  lastSyncAt?: string;
  syncIntervalMinutes?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DataExportJob {
  id: string;
  module: string;
  format: 'CSV' | 'EXCEL' | 'JSON';
  startDate: string;
  endDate: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  downloadUrl?: string;
  createdAt: string;
}
