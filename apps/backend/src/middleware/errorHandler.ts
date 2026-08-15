import { Request, Response, NextFunction } from 'express';

interface AppError extends Error {
  statusCode?: number;
  status?: number;
  expose?: boolean;
  code?: string;
}

/**
 * Client-facing errors must never carry internal detail. A Prisma failure used
 * to be returned verbatim, which exposed the absolute source path, a snippet of
 * the failing query and the schema shape. Only messages explicitly marked
 * `expose` (our own HttpError) or carrying a 4xx status are passed through.
 */
export function errorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  const statusCode = err.statusCode ?? err.status ?? 500;

  // Always log the full error server-side; only the response is sanitised.
  if (statusCode >= 500) {
    console.error(err);
  } else {
    console.warn(`${statusCode} ${err.message}`);
  }

  // If the response already started streaming, the only safe action is to let
  // Express destroy the socket rather than append a second body.
  if (res.headersSent) {
    next(err);
    return;
  }

  const safeToExpose = err.expose === true || (statusCode >= 400 && statusCode < 500);
  const message = safeToExpose && err.message ? err.message : 'Internal Server Error';

  res.status(statusCode).json({ error: message });
}
