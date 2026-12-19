import { queryOne } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyToken } from '../utils/jwt.js';

function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim() || null;
}

function loadUserFromToken(token) {
  const decoded = verifyToken(token);
  const user = queryOne(
    `SELECT id, name, email, role, phone, location, bio, avatar_url, created_at, updated_at
     FROM users WHERE id = ?`,
    [decoded.sub]
  );
  return user;
}

export function authenticate(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw ApiError.unauthorized('Missing Bearer token', 'TOKEN_MISSING');
    }

    const user = loadUserFromToken(token);
    if (!user) {
      throw ApiError.unauthorized('Account not found', 'USER_NOT_FOUND');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof ApiError) {
      return next(err);
    }
    if (err.name === 'TokenExpiredError') {
      return next(ApiError.unauthorized('Token has expired. Please login again.', 'TOKEN_EXPIRED'));
    }
    return next(ApiError.unauthorized('Invalid authentication token', 'TOKEN_INVALID'));
  }
}

export function optionalAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const user = loadUserFromToken(token);
    req.user = user || null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required', 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
          'FORBIDDEN_ROLE'
        )
      );
    }
    return next();
  };
}
