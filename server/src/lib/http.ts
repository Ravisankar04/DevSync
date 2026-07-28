import type { NextFunction, Request, Response } from 'express';
import type { ApiError, ApiSuccess } from '@devsync/shared';

export class AppError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function ok<T>(res: Response, data: T, meta?: ApiSuccess<T>['meta'], status = 200) {
  const body: ApiSuccess<T> = { success: true, data, meta };
  return res.status(status).json(body);
}

export function fail(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  const body: ApiError = {
    success: false,
    error: { code, message, details },
  };
  return res.status(status).json(body);
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const status =
    typeof err === 'object' && err && 'status' in err
      ? Number((err as { status: number }).status)
      : 500;
  const code =
    typeof err === 'object' && err && 'code' in err
      ? String((err as { code: string }).code)
      : 'INTERNAL_ERROR';
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  const details =
    typeof err === 'object' && err && 'details' in err
      ? (err as { details: unknown }).details
      : undefined;

  if (status >= 500) {
    console.error(err);
  }

  return fail(res, status || 500, code, message, details);
}
