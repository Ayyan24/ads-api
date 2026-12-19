import bcrypt from 'bcryptjs';
import { execute, queryOne } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken } from '../utils/jwt.js';
import { sendSuccess } from '../utils/response.js';
import { serializeUser } from '../utils/serializers.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, location, bio } = req.body;

  const existing = queryOne('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) {
    throw ApiError.conflict('Email is already registered', 'EMAIL_EXISTS');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = execute(
    `INSERT INTO users (name, email, password, role, phone, location, bio)
     VALUES (?, ?, ?, 'user', ?, ?, ?)`,
    [name, email, hashedPassword, phone || '', location || '', bio || '']
  );

  const user = queryOne(
    `SELECT id, name, email, role, phone, location, bio, avatar_url, created_at, updated_at
     FROM users WHERE id = ?`,
    [result.lastInsertRowid]
  );

  const token = signToken({ sub: user.id, role: user.role });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account registered successfully',
    data: {
      user: serializeUser(user),
      token,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = queryOne(
    `SELECT id, name, email, password, role, phone, location, bio, avatar_url, created_at, updated_at
     FROM users WHERE email = ?`,
    [email]
  );

  if (!user) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const token = signToken({ sub: user.id, role: user.role });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful',
    data: {
      user: serializeUser(user),
      token,
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Authenticated user retrieved successfully',
    data: {
      user: serializeUser(req.user),
    },
  });
});
