import { Response } from 'express';

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export function success<T>(res: Response, data: T, statusCode: number = 200): Response {
  return res.status(statusCode).json({
    success: true,
    data,
  });
}

export function paginated<T>(res: Response, data: T[], pagination: PaginationMeta, statusCode: number = 200): Response {
  return res.status(statusCode).json({
    success: true,
    data,
    pagination,
  });
}

export function error(res: Response, message: string, statusCode: number = 500): Response {
  return res.status(statusCode).json({
    success: false,
    error: getErrorType(statusCode),
    message,
    statusCode,
  });
}

function getErrorType(statusCode: number): string {
  const errorTypes: Record<number, string> = {
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    409: 'Conflict',
    429: 'Too Many Requests',
    500: 'Internal Server Error',
  };
  return errorTypes[statusCode] || 'Error';
}
