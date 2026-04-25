'use client';

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  className?: string;
}

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

export function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onLimitChange,
  className,
}: PaginationProps) {
  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  const getPageNumbers = () => {
    const delta = 2;
    const range: (number | '...')[] = [];
    const left = Math.max(2, page - delta);
    const right = Math.min(totalPages - 1, page + delta);

    range.push(1);

    if (left > 2) range.push('...');

    for (let i = left; i <= right; i++) {
      range.push(i);
    }

    if (right < totalPages - 1) range.push('...');

    if (totalPages > 1) range.push(totalPages);

    return range;
  };

  if (totalPages <= 1 && total <= limit) return null;

  return (
    <div
      className={twMerge(
        'flex flex-col sm:flex-row items-center justify-between gap-4 px-2',
        className
      )}
    >
      <div className="flex items-center gap-4 text-sm text-gray-600">
        <span>
          총 <strong className="text-gray-900">{total.toLocaleString()}</strong>건 중{' '}
          <strong className="text-gray-900">{startItem.toLocaleString()}</strong>–
          <strong className="text-gray-900">{endItem.toLocaleString()}</strong>
        </span>
        {onLimitChange && (
          <div className="flex items-center gap-2">
            <label className="text-gray-500">페이지당</label>
            <select
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="h-8 rounded border border-gray-300 bg-white px-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}건
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <nav className="flex items-center gap-1" aria-label="페이지 네비게이션">
        <PageButton
          onClick={() => onPageChange(1)}
          disabled={page === 1}
          aria-label="첫 페이지"
        >
          <ChevronsLeft className="h-4 w-4" />
        </PageButton>
        <PageButton
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          aria-label="이전 페이지"
        >
          <ChevronLeft className="h-4 w-4" />
        </PageButton>

        {getPageNumbers().map((pageNum, idx) =>
          pageNum === '...' ? (
            <span key={`ellipsis-${idx}`} className="px-2 text-gray-400">
              …
            </span>
          ) : (
            <PageButton
              key={pageNum}
              onClick={() => onPageChange(pageNum as number)}
              isActive={pageNum === page}
              aria-label={`${pageNum}페이지`}
              aria-current={pageNum === page ? 'page' : undefined}
            >
              {pageNum}
            </PageButton>
          )
        )}

        <PageButton
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          aria-label="다음 페이지"
        >
          <ChevronRight className="h-4 w-4" />
        </PageButton>
        <PageButton
          onClick={() => onPageChange(totalPages)}
          disabled={page === totalPages}
          aria-label="마지막 페이지"
        >
          <ChevronsRight className="h-4 w-4" />
        </PageButton>
      </nav>
    </div>
  );
}

interface PageButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isActive?: boolean;
}

function PageButton({ isActive, className, children, ...props }: PageButtonProps) {
  return (
    <button
      className={twMerge(
        'flex h-9 min-w-[36px] items-center justify-center rounded-lg px-2 text-sm font-medium transition-all duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        'disabled:pointer-events-none disabled:opacity-40',
        isActive
          ? 'bg-brand text-white shadow-sm'
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
