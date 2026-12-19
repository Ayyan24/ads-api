import { execute, queryAll, queryOne } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';
import { serializeAd } from '../utils/serializers.js';

export const getFavorites = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const offset = (page - 1) * limit;

  const totalRow = queryOne('SELECT COUNT(*) AS total FROM favorites WHERE user_id = ?', [
    req.user.id,
  ]);

  const rows = queryAll(
    `SELECT a.*,
            f.created_at AS favorited_at,
            c.name AS category_name, c.slug AS category_slug,
            sc.name AS subcategory_name, sc.slug AS subcategory_slug,
            u.name AS seller_name, u.location AS seller_location, u.avatar_url AS seller_avatar_url,
            (SELECT COUNT(*) FROM favorites f2 WHERE f2.ad_id = a.id) AS favorites_count,
            1 AS is_favorited
     FROM favorites f
     JOIN ads a ON a.id = f.ad_id
     JOIN categories c ON c.id = a.category_id
     LEFT JOIN subcategories sc ON sc.id = a.subcategory_id
     JOIN users u ON u.id = a.user_id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC, f.id DESC
     LIMIT ? OFFSET ?`,
    [req.user.id, limit, offset]
  );

  const data = rows.map((row) => ({
    ...serializeAd(row),
    favoritedAt: row.favorited_at,
  }));

  return sendPaginated(res, {
    message: 'Favorites retrieved successfully',
    data,
    page,
    limit,
    total: Number(totalRow.total || 0),
  });
});

export const addFavorite = asyncHandler(async (req, res) => {
  const { adId } = req.params;

  const ad = queryOne('SELECT id, title FROM ads WHERE id = ?', [adId]);
  if (!ad) {
    throw ApiError.notFound('Ad not found', 'AD_NOT_FOUND');
  }

  const existing = queryOne('SELECT id FROM favorites WHERE user_id = ? AND ad_id = ?', [
    req.user.id,
    adId,
  ]);
  if (existing) {
    throw ApiError.conflict('Ad is already in your favorites', 'ALREADY_FAVORITED');
  }

  execute('INSERT INTO favorites (user_id, ad_id) VALUES (?, ?)', [req.user.id, adId]);

  const countRow = queryOne('SELECT COUNT(*) AS count FROM favorites WHERE ad_id = ?', [adId]);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Ad added to favorites',
    data: {
      adId,
      adTitle: ad.title,
      isFavorited: true,
      favoritesCount: Number(countRow.count || 1),
    },
  });
});

export const removeFavorite = asyncHandler(async (req, res) => {
  const { adId } = req.params;

  const result = execute('DELETE FROM favorites WHERE user_id = ? AND ad_id = ?', [
    req.user.id,
    adId,
  ]);

  if (result.changes === 0) {
    throw ApiError.notFound('Ad was not found in your favorites', 'FAVORITE_NOT_FOUND');
  }

  const countRow = queryOne('SELECT COUNT(*) AS count FROM favorites WHERE ad_id = ?', [adId]);

  return sendSuccess(res, {
    message: 'Ad removed from favorites',
    data: {
      adId,
      isFavorited: false,
      favoritesCount: Number(countRow.count || 0),
    },
  });
});

export const checkFavorite = asyncHandler(async (req, res) => {
  const { adId } = req.params;
  const ad = queryOne('SELECT id FROM ads WHERE id = ?', [adId]);
  if (!ad) {
    throw ApiError.notFound('Ad not found', 'AD_NOT_FOUND');
  }

  const existing = queryOne('SELECT id FROM favorites WHERE user_id = ? AND ad_id = ?', [
    req.user.id,
    adId,
  ]);

  return sendSuccess(res, {
    message: 'Favorite status checked successfully',
    data: {
      adId,
      isFavorited: Boolean(existing),
    },
  });
});
