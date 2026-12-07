import { Request, Response, NextFunction } from 'express';
import logger from '../lib/logger.js';

export function errorMiddleware(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) {
  logger.error({ err, path: req.path, stack: err.stack }, 'Unhandled error');

  const isProduction = process.env.NODE_ENV === 'production';
  const statusCode = (err as { statusCode?: number }).statusCode || 500;
  const message = isProduction
    ? 'Internal server error'
    : err.message || 'Internal server error';

  res.status(statusCode).json({
    status: statusCode,
    message,
    timestamp: new Date().toISOString(),
    ...(isProduction ? {} : { stack: err.stack }),
  });
}
