import type { FastifyRequest } from 'fastify';
import { paginationSchema, type PaginatedResponse } from '@math-tutor/shared';

export function getPagination(request: FastifyRequest) {
  const query = request.query as { page?: string; limit?: string };
  const result = paginationSchema.safeParse(query);
  if (result.success) {
    return result.data;
  }
  return { page: 1, limit: 20 };
}

export function paginate<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResponse<T> {
  return {
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
