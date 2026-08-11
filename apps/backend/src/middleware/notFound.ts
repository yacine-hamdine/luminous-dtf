import { Request, Response, NextFunction } from 'express';

export function notFound(_req: Request, _res: Response, next: NextFunction): void {
  const error = new Error('Not Found') as Error & { statusCode?: number };
  error.statusCode = 404;
  next(error);
}