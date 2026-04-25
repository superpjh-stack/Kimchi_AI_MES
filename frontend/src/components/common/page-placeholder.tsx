'use client';

import { useRouter } from 'next/navigation';
import { Construction, ChevronLeft, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type PlaceholderStatus = 'planning' | 'developing' | 'coming-soon';

interface PagePlaceholderProps {
  title: string;
  description?: string;
  groupLabel: string;
  status?: PlaceholderStatus;
  features?: string[];
}

const statusConfig: Record<PlaceholderStatus, { label: string; variant: 'default' | 'warning' | 'info' }> = {
  planning: { label: '기획중', variant: 'default' },
  developing: { label: '개발중', variant: 'warning' },
  'coming-soon': { label: 'Coming Soon', variant: 'info' },
};

export function PagePlaceholder({
  title,
  description,
  groupLabel,
  status = 'planning',
  features,
}: PagePlaceholderProps) {
  const router = useRouter();
  const config = statusConfig[status];

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">{groupLabel}</span>
            <span className="text-sm text-gray-300">/</span>
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            <Badge variant={config.variant}>{config.label}</Badge>
          </div>
          {description && (
            <p className="text-sm text-gray-500">{description}</p>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.back()}
          className="flex items-center gap-1.5"
        >
          <ChevronLeft className="h-4 w-4" />
          이전으로 돌아가기
        </Button>
      </div>

      {/* Placeholder Card */}
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-20 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50">
            <Construction className="h-8 w-8 text-amber-500" />
          </div>
          <h2 className="mb-2 text-lg font-semibold text-gray-900">
            {title} 페이지 준비중
          </h2>
          <p className="mb-6 max-w-sm text-sm text-gray-500">
            현재 이 기능은 개발 중입니다. 곧 사용하실 수 있습니다.
          </p>

          {features && features.length > 0 && (
            <div className="w-full max-w-sm rounded-lg bg-gray-50 p-4 text-left">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
                예정 기능
              </p>
              <ul className="space-y-2">
                {features.map((feature, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-300" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
