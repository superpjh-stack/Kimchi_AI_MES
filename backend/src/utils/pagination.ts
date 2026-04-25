import { Request } from 'express';

export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
  sortBy: string;
  sortOrder: 'ASC' | 'DESC';
}

export function parsePagination(
  req: Request,
  defaultSortBy = 'created_at',
  defaultSortOrder: 'ASC' | 'DESC' = 'DESC'
): PaginationParams {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));
  const offset = (page - 1) * limit;
  const sortBy = String(req.query.sortBy || defaultSortBy).replace(/[^a-zA-Z0-9_]/g, '');
  const rawOrder = String(req.query.sortOrder || defaultSortOrder).toUpperCase();
  const sortOrder: 'ASC' | 'DESC' = rawOrder === 'ASC' ? 'ASC' : 'DESC';

  return { page, limit, offset, sortBy, sortOrder };
}

export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function buildPaginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  limit: number
): PaginatedResponse<T> {
  return {
    success: true,
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
