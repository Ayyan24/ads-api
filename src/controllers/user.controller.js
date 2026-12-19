import bcrypt from 'bcryptjs';
import { execute, queryAll, queryOne } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';
import { serializeAd, serializeUser } from '../utils/serializers.js';

export const getMyProfile = asyncHandler(async (req, res) => {
  const stats = queryOne(
    `SELECT
       (SELECT COUNT(*) FROM ads WHERE user_id = ?) AS totalAds,
       (SELECT COUNT(*) FROM ads WHERE user_id = ? AND status = 'active') AS activeAds,
       (SELECT COUNT(*) FROM favorites WHERE user_id = ?) AS totalFavorites`,
    [req.user.id, req.user.id, req.user.id]
  );

  return sendSuccess(res, {
    message: 'Profile retrieved successfully',
    data: {
      user: serializeUser(req.user),
      stats: {
        totalAds: Number(stats.totalAds || 0),
        activeAds: Number(stats.activeAds || 0),
        totalFavorites: Number(stats.totalFavorites || 0),
      },
    },
  });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const fieldMap = {
    name: 'name',
    phone: 'phone',
    location: 'location',
    bio: 'bio',
    avatarUrl: 'avatar_url',
  };

  const setClauses = [];
  const params = [];

  for (const [bodyKey, column] of Object.entries(fieldMap)) {
    if (req.body[bodyKey] !== undefined) {
      setClauses.push(`${column} = ?`);
      params.push(req.body[bodyKey]);
    }
  }

  setClauses.push("updated_at = datetime('now')");
  params.push(req.user.id);

  execute(`UPDATE users SET ${setClauses.join(', ')} WHERE id = ?`, params);

  const updated = queryOne(
    `SELECT id, name, email, role, phone, location, bio, avatar_url, created_at, updated_at
     FROM users WHERE id = ?`,
    [req.user.id]
  );

  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: {
      user: serializeUser(updated),
    },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = queryOne('SELECT id, password FROM users WHERE id = ?', [req.user.id]);
  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) {
    throw ApiError.badRequest('Current password is incorrect', undefined, 'INVALID_PASSWORD');
  }

  const hashed = await bcrypt.hash(newPassword, 10);
  execute("UPDATE users SET password = ?, updated_at = datetime('now') WHERE id = ?", [
    hashed,
    req.user.id,
  ]);

  return sendSuccess(res, {
    message: 'Password changed successfully',
    data: null,
  });
});

export const getPublicProfile = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const user = queryOne(
    `SELECT id, name, location, bio, avatar_url, created_at
     FROM users WHERE id = ?`,
    [id]
  );

  if (!user) {
    throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
  }

  const stats = queryOne(
    `SELECT COUNT(*) AS activeAds FROM ads WHERE user_id = ? AND status = 'active'`,
    [id]
  );

  return sendSuccess(res, {
    message: 'Public profile retrieved successfully',
    data: {
      user: serializeUser(user, { includePrivate: false }),
      stats: {
        activeAds: Number(stats.activeAds || 0),
      },
    },
  });
});

export const getMyAds = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.query;
  const offset = (page - 1) * limit;

  const conditions = ['a.user_id = ?'];
  const params = [req.user.id];

  if (status) {
    conditions.push('a.status = ?');
    params.push(status);
  }

  const whereSql = conditions.join(' AND ');
  const totalRow = queryOne(`SELECT COUNT(*) AS total FROM ads a WHERE ${whereSql}`, params);

  const rows = queryAll(
    `SELECT a.*,
            c.name AS category_name, c.slug AS category_slug,
            sc.name AS subcategory_name, sc.slug AS subcategory_slug,
            u.name AS seller_name, u.location AS seller_location, u.avatar_url AS seller_avatar_url,
            (SELECT COUNT(*) FROM favorites f WHERE f.ad_id = a.id) AS favorites_count
     FROM ads a
     JOIN categories c ON c.id = a.category_id
     LEFT JOIN subcategories sc ON sc.id = a.subcategory_id
     JOIN users u ON u.id = a.user_id
     WHERE ${whereSql}
     ORDER BY a.created_at DESC, a.id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return sendPaginated(res, {
    message: 'Your ads retrieved successfully',
    data: rows.map(serializeAd),
    page,
    limit,
    total: Number(totalRow.total || 0),
  });
});

export const getUserAds = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { page, limit } = req.query;
  const offset = (page - 1) * limit;

  const user = queryOne('SELECT id FROM users WHERE id = ?', [id]);
  if (!user) {
    throw ApiError.notFound('User not found', 'USER_NOT_FOUND');
  }

  const totalRow = queryOne(
    `SELECT COUNT(*) AS total FROM ads WHERE user_id = ? AND status = 'active'`,
    [id]
  );

  const rows = queryAll(
    `SELECT a.*,
            c.name AS category_name, c.slug AS category_slug,
            sc.name AS subcategory_name, sc.slug AS subcategory_slug,
            u.name AS seller_name, u.location AS seller_location, u.avatar_url AS seller_avatar_url,
            (SELECT COUNT(*) FROM favorites f WHERE f.ad_id = a.id) AS favorites_count
     FROM ads a
     JOIN categories c ON c.id = a.category_id
     LEFT JOIN subcategories sc ON sc.id = a.subcategory_id
     JOIN users u ON u.id = a.user_id
     WHERE a.user_id = ? AND a.status = 'active'
     ORDER BY a.created_at DESC, a.id DESC
     LIMIT ? OFFSET ?`,
    [id, limit, offset]
  );

  return sendPaginated(res, {
    message: 'User ads retrieved successfully',
    data: rows.map(serializeAd),
    page,
    limit,
    total: Number(totalRow.total || 0),
  });
});
