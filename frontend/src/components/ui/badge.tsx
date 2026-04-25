import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { twMerge } from 'tailwind-merge';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-gray-100 text-gray-700',
        success: 'bg-green-50 text-success',
        warning: 'bg-amber-50 text-warning',
        danger: 'bg-red-50 text-danger',
        info: 'bg-blue-50 text-info',
        brand: 'bg-brand-50 text-brand',
        ai: 'bg-purple-50 text-ai',
        outline: 'border border-gray-300 text-gray-700 bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

function Badge({ className, variant, dot, children, ...props }: BadgeProps) {
  return (
    <span className={twMerge(badgeVariants({ variant }), className)} {...props}>
      {dot && (
        <span
          className={twMerge(
            'h-1.5 w-1.5 rounded-full',
            variant === 'success' ? 'bg-success' :
            variant === 'warning' ? 'bg-warning' :
            variant === 'danger' ? 'bg-danger' :
            variant === 'info' ? 'bg-info' :
            variant === 'brand' ? 'bg-brand' :
            variant === 'ai' ? 'bg-ai' :
            'bg-gray-500'
          )}
        />
      )}
      {children}
    </span>
  );
}

// Specialized status badges

export type ReceivingStatusBadge = 'PENDING' | 'INSPECTING' | 'ACCEPTED' | 'REJECTED';
export type PlanStatusBadge = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type ShipmentStatusBadge = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'CANCELLED';
export type InspectionResultBadge = 'PENDING' | 'PASS' | 'FAIL' | 'CONDITIONAL';
export type AnomalySeverityBadge = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type StockStatusBadge = 'NORMAL' | 'LOW' | 'CRITICAL' | 'OUT_OF_STOCK' | 'EXCESS';

const receivingStatusMap: Record<ReceivingStatusBadge, { label: string; variant: BadgeProps['variant'] }> = {
  PENDING: { label: '입고대기', variant: 'default' },
  INSPECTING: { label: '검사중', variant: 'warning' },
  ACCEPTED: { label: '합격', variant: 'success' },
  REJECTED: { label: '불합격', variant: 'danger' },
};

const planStatusMap: Record<PlanStatusBadge, { label: string; variant: BadgeProps['variant'] }> = {
  PLANNED: { label: '계획', variant: 'info' },
  IN_PROGRESS: { label: '진행중', variant: 'warning' },
  COMPLETED: { label: '완료', variant: 'success' },
  CANCELLED: { label: '취소', variant: 'default' },
};

const shipmentStatusMap: Record<ShipmentStatusBadge, { label: string; variant: BadgeProps['variant'] }> = {
  PENDING: { label: '출하대기', variant: 'default' },
  CONFIRMED: { label: '출하확정', variant: 'info' },
  SHIPPED: { label: '출하완료', variant: 'success' },
  CANCELLED: { label: '취소', variant: 'danger' },
};

const inspectionResultMap: Record<InspectionResultBadge, { label: string; variant: BadgeProps['variant'] }> = {
  PENDING: { label: '검사대기', variant: 'default' },
  PASS: { label: 'PASS', variant: 'success' },
  FAIL: { label: 'FAIL', variant: 'danger' },
  CONDITIONAL: { label: '조건부', variant: 'warning' },
};

const anomalySeverityMap: Record<AnomalySeverityBadge, { label: string; variant: BadgeProps['variant'] }> = {
  LOW: { label: '낮음', variant: 'info' },
  MEDIUM: { label: '보통', variant: 'warning' },
  HIGH: { label: '높음', variant: 'danger' },
  CRITICAL: { label: '긴급', variant: 'danger' },
};

const stockStatusMap: Record<StockStatusBadge, { label: string; variant: BadgeProps['variant'] }> = {
  NORMAL: { label: '정상', variant: 'success' },
  LOW: { label: '부족', variant: 'warning' },
  CRITICAL: { label: '위험', variant: 'danger' },
  OUT_OF_STOCK: { label: '재고없음', variant: 'danger' },
  EXCESS: { label: '과잉', variant: 'info' },
};

export function ReceivingStatusBadgeComp({ status }: { status: ReceivingStatusBadge }) {
  const config = receivingStatusMap[status];
  return <Badge variant={config.variant} dot>{config.label}</Badge>;
}

export function PlanStatusBadgeComp({ status }: { status: PlanStatusBadge }) {
  const config = planStatusMap[status];
  return <Badge variant={config.variant} dot>{config.label}</Badge>;
}

export function ShipmentStatusBadgeComp({ status }: { status: ShipmentStatusBadge }) {
  const config = shipmentStatusMap[status];
  return <Badge variant={config.variant} dot>{config.label}</Badge>;
}

export function InspectionResultBadgeComp({ result }: { result: InspectionResultBadge }) {
  const config = inspectionResultMap[result];
  return <Badge variant={config.variant} dot>{config.label}</Badge>;
}

export function AnomalySeverityBadgeComp({ severity }: { severity: AnomalySeverityBadge }) {
  const config = anomalySeverityMap[severity];
  return (
    <Badge variant={config.variant} dot className={severity === 'CRITICAL' ? 'animate-pulse' : ''}>
      {config.label}
    </Badge>
  );
}

export function StockStatusBadgeComp({ status }: { status: StockStatusBadge }) {
  const config = stockStatusMap[status];
  return <Badge variant={config.variant} dot>{config.label}</Badge>;
}

export { Badge, badgeVariants };
