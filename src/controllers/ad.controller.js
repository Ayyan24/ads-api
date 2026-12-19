import { execute, queryAll, queryOne } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../utils/response.js';
import { serializeAd } from '../utils/serializers.js';

const SORT_MAP = {
  newest: 'a.created_at DESC, a.id DESC',
  oldest: 'a.created_at ASC, a.id ASC',
  price_asc: 'a.price ASC, a.id DESC',
  price_desc: 'a.price DESC, a.id DESC',
  popular: 'a.views DESC, a.id DESC',
};

function fetchAdById(id, viewerUserId = null) {
  const favExpr = viewerUserId
    ? `EXISTS(SELECT 1 FROM favorites f WHERE f.ad_id = a.id AND f.user_id = ?)`
    : '0';
  const params = viewerUserId ? [viewerUserId, id] : [id];

  return queryOne(
    `SELECT a.*,
            c.name AS category_name, c.slug AS category_slug,
            sc.name AS subcategory_name, sc.slug AS subcategory_slug,
            u.name AS seller_name, u.location AS seller_location, u.avatar_url AS seller_avatar_url,
            (SELECT COUNT(*) FROM favorites f WHERE f.ad_id = a.id) AS favorites_count,
            ${favExpr} AS is_favorited
     FROM ads a
     JOIN categories c ON c.id = a.category_id
     LEFT JOIN subcategories sc ON sc.id = a.subcategory_id
     JOIN users u ON u.id = a.user_id
     WHERE a.id = ?`,
    params
  );
}

function assertCategoryAndSubcategory(categoryId, subcategoryId) {
  const category = queryOne('SELECT id FROM categories WHERE id = ?', [categoryId]);
  if (!category) {
    throw ApiError.badRequest('Selected category does not exist', undefined, 'INVALID_CATEGORY');
  }

  if (subcategoryId !== null && subcategoryId !== undefined) {
    const subcategory = queryOne(
      'SELECT id, category_id FROM subcategories WHERE id = ?',
      [subcategoryId]
    );
    if (!subcategory) {
      throw ApiError.badRequest(
        'Selected subcategory does not exist',
        undefined,
        'INVALID_SUBCATEGORY'
      );
    }
    if (Number(subcategory.category_id) !== Number(categoryId)) {
      throw ApiError.badRequest(
        'Selected subcategory does not belong to the chosen category',
        undefined,
        'SUBCATEGORY_CATEGORY_MISMATCH'
      );
    }
  }
}

export const listAds = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    subcategory,
    minPrice,
    maxPrice,
    location,
    condition,
    status,
    sort,
    page,
    limit,
  } = req.query;

  const conditions = [];
  const params = [];

  conditions.push('a.status = ?');
  params.push(status);

  if (q) {
    const like = `%${q}%`;
    conditions.push(
      '(a.title LIKE ? COLLATE NOCASE OR a.description LIKE ? COLLATE NOCASE OR a.location LIKE ? COLLATE NOCASE)'
    );
    params.push(like, like, like);
  }

  if (category) {
    if (/^\d+$/.test(category)) {
      conditions.push('a.category_id = ?');
      params.push(Number(category));
    } else {
      conditions.push('c.slug = ?');
      params.push(category.toLowerCase());
    }
  }

  if (subcategory) {
    if (/^\d+$/.test(subcategory)) {
      conditions.push('a.subcategory_id = ?');
      params.push(Number(subcategory));
    } else {
      conditions.push('sc.slug = ?');
      params.push(subcategory.toLowerCase());
    }
  }

  if (minPrice !== undefined) {
    conditions.push('a.price >= ?');
    params.push(minPrice);
  }

  if (maxPrice !== undefined) {
    conditions.push('a.price <= ?');
    params.push(maxPrice);
  }

  if (location) {
    conditions.push('a.location LIKE ? COLLATE NOCASE');
    params.push(`%${location}%`);
  }

  if (condition) {
    conditions.push('a.condition = ?');
    params.push(condition);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = SORT_MAP[sort] || SORT_MAP.newest;
  const offset = (page - 1) * limit;

  const countRow = queryOne(
    `SELECT COUNT(*) AS total
     FROM ads a
     JOIN categories c ON c.id = a.category_id
     LEFT JOIN subcategories sc ON sc.id = a.subcategory_id
     ${whereSql}`,
    params
  );

  const viewerId = req.user?.id || null;
  const favExpr = viewerId
    ? `EXISTS(SELECT 1 FROM favorites f WHERE f.ad_id = a.id AND f.user_id = ?)`
    : '0';
  const selectParams = viewerId ? [viewerId, ...params, limit, offset] : [...params, limit, offset];

  const rows = queryAll(
    `SELECT a.*,
            c.name AS category_name, c.slug AS category_slug,
            sc.name AS subcategory_name, sc.slug AS subcategory_slug,
            u.name AS seller_name, u.location AS seller_location, u.avatar_url AS seller_avatar_url,
            (SELECT COUNT(*) FROM favorites f WHERE f.ad_id = a.id) AS favorites_count,
            ${favExpr} AS is_favorited
     FROM ads a
     JOIN categories c ON c.id = a.category_id
     LEFT JOIN subcategories sc ON sc.id = a.subcategory_id
     JOIN users u ON u.id = a.user_id
     ${whereSql}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    selectParams
  );

  const appliedFilters = {};
  if (q) appliedFilters.q = q;
  if (category) appliedFilters.category = category;
  if (subcategory) appliedFilters.subcategory = subcategory;
  if (minPrice !== undefined) appliedFilters.minPrice = minPrice;
  if (maxPrice !== undefined) appliedFilters.maxPrice = maxPrice;
  if (location) appliedFilters.location = location;
  if (condition) appliedFilters.condition = condition;
  if (status) appliedFilters.status = status;
  if (sort) appliedFilters.sort = sort;

  return sendPaginated(res, {
    message: 'Ads retrieved successfully',
    data: rows.map(serializeAd),
    page,
    limit,
    total: Number(countRow.total || 0),
    filters: appliedFilters,
  });
});

export const getAdById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const exists = queryOne('SELECT id FROM ads WHERE id = ?', [id]);
  if (!exists) {
    throw ApiError.notFound('Ad not found', 'AD_NOT_FOUND');
  }

  execute('UPDATE ads SET views = views + 1 WHERE id = ?', [id]);

  const ad = fetchAdById(id, req.user?.id || null);

  return sendSuccess(res, {
    message: 'Ad retrieved successfully',
    data: serializeAd(ad),
  });
});

export const createAd = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    price,
    currency,
    condition,
    location,
    contactPhone,
    images,
    categoryId,
    subcategoryId,
  } = req.body;

  assertCategoryAndSubcategory(categoryId, subcategoryId);

  const result = execute(
    `INSERT INTO ads (
       user_id, category_id, subcategory_id, title, description, price, currency,
       condition, location, contact_phone, images, status
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
    [
      req.user.id,
      categoryId,
      subcategoryId ?? null,
      title,
      description,
      price,
      currency,
      condition,
      location,
      contactPhone || req.user.phone || '',
      JSON.stringify(images || []),
    ]
  );

  const ad = fetchAdById(result.lastInsertRowid, req.user.id);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Ad created successfully',
    data: serializeAd(ad),
  });
});

export const updateAd = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = queryOne('SELECT * FROM ads WHERE id = ?', [id]);
  if (!existing) {
    throw ApiError.notFound('Ad not found', 'AD_NOT_FOUND');
  }

  if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only update your own ads', 'NOT_AD_OWNER');
  }

  const nextCategoryId =
    req.body.categoryId !== undefined ? req.body.categoryId : existing.category_id;
  const nextSubcategoryId =
    req.body.subcategoryId !== undefined
      ? req.body.subcategoryId
      : req.body.categoryId !== undefined && Number(req.body.categoryId) !== Number(existing.category_id)
        ? null
        : existing.subcategory_id;

  assertCategoryAndSubcategory(nextCategoryId, nextSubcategoryId);

  const fieldMap = {
    title: 'title',
    description: 'description',
    price: 'price',
    currency: 'currency',
    condition: 'condition',
    location: 'location',
    contactPhone: 'contact_phone',
    status: 'status',
  };

  const setClauses = ['category_id = ?', 'subcategory_id = ?'];
  const params = [nextCategoryId, nextSubcategoryId ?? null];

  for (const [bodyKey, col] of Object.entries(fieldMap)) {
    if (req.body[bodyKey] !== undefined) {
      setClauses.push(`${col} = ?`);
      params.push(req.body[bodyKey]);
    }
  }

  if (req.body.images !== undefined) {
    setClauses.push('images = ?');
    params.push(JSON.stringify(req.body.images));
  }

  setClauses.push("updated_at = datetime('now')");
  params.push(id);

  execute(`UPDATE ads SET ${setClauses.join(', ')} WHERE id = ?`, params);

  const updated = fetchAdById(id, req.user.id);

  return sendSuccess(res, {
    message: 'Ad updated successfully',
    data: serializeAd(updated),
  });
});

export const updateAdStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const existing = queryOne('SELECT id, user_id FROM ads WHERE id = ?', [id]);
  if (!existing) {
    throw ApiError.notFound('Ad not found', 'AD_NOT_FOUND');
  }

  if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only update status of your own ads', 'NOT_AD_OWNER');
  }

  execute("UPDATE ads SET status = ?, updated_at = datetime('now') WHERE id = ?", [status, id]);

  const updated = fetchAdById(id, req.user.id);

  return sendSuccess(res, {
    message: `Ad marked as ${status}`,
    data: serializeAd(updated),
  });
});

export const deleteAd = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = queryOne('SELECT id, user_id FROM ads WHERE id = ?', [id]);
  if (!existing) {
    throw ApiError.notFound('Ad not found', 'AD_NOT_FOUND');
  }

  if (existing.user_id !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only delete your own ads', 'NOT_AD_OWNER');
  }

  execute('DELETE FROM ads WHERE id = ?', [id]);

  return sendSuccess(res, {
    message: 'Ad deleted successfully',
    data: { id },
  });
});
