import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req, res, next) {
  next(
    ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`, 'ROUTE_NOT_FOUND')
  );
}

export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred';
  let details = err.details;

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Invalid JSON payload in request body';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'TOKEN_INVALID';
    message = 'Invalid authentication token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired';
  } else if (typeof err.message === 'string' && err.message.includes('UNIQUE constraint failed')) {
    statusCode = 409;
    code = 'DUPLICATE_ENTRY';
    message = 'A record with this unique value already exists';
  } else if (typeof err.message === 'string' && err.message.includes('FOREIGN KEY constraint failed')) {
    statusCode = 400;
    code = 'FOREIGN_KEY_CONSTRAINT';
    message = 'Referenced resource does not exist or cannot be deleted while in use';
  }

  if (statusCode >= 500 && !env.isTest) {
    console.error('[ERROR]', err);
  }

  const errorPayload = { code };
  if (details !== undefined) {
    errorPayload.details = details;
  }
  if (!env.isProd && statusCode >= 500 && err.stack) {
    errorPayload.stack = err.stack;
  }

  return res.status(statusCode).json({
    success: false,
    message: env.isProd && statusCode >= 500 ? 'Internal server error' : message,
    error: errorPayload,
  });
}
