import { execute, queryAll, queryOne } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { serializeCategory, serializeSubcategory } from '../utils/serializers.js';
import { slugify } from '../utils/slugify.js';

function findCategoryByIdOrSlug(identifier) {
  const isNumeric = /^\d+$/.test(String(identifier));
  if (isNumeric) {
    return queryOne(
      `SELECT c.*,
              (SELECT COUNT(*) FROM ads a WHERE a.category_id = c.id AND a.status = 'active') AS ads_count
       FROM categories c
       WHERE c.id = ?`,
      [Number(identifier)]
    );
  }
  return queryOne(
    `SELECT c.*,
            (SELECT COUNT(*) FROM ads a WHERE a.category_id = c.id AND a.status = 'active') AS ads_count
     FROM categories c
     WHERE c.slug = ?`,
    [String(identifier).toLowerCase()]
  );
}

export const listCategories = asyncHandler(async (req, res) => {
  const categories = queryAll(
    `SELECT c.*,
            (SELECT COUNT(*) FROM ads a WHERE a.category_id = c.id AND a.status = 'active') AS ads_count
     FROM categories c
     ORDER BY c.name ASC`
  );

  const subcategories = queryAll(
    `SELECT sc.*,
            (SELECT COUNT(*) FROM ads a WHERE a.subcategory_id = sc.id AND a.status = 'active') AS ads_count
     FROM subcategories sc
     ORDER BY sc.name ASC`
  );

  const subByCategory = new Map();
  for (const sc of subcategories) {
    if (!subByCategory.has(sc.category_id)) {
      subByCategory.set(sc.category_id, []);
    }
    subByCategory.get(sc.category_id).push(serializeSubcategory(sc));
  }

  const data = categories.map((cat) =>
    serializeCategory(cat, subByCategory.get(cat.id) || [])
  );

  return sendSuccess(res, {
    message: 'Categories retrieved successfully',
    data,
  });
});

export const getCategory = asyncHandler(async (req, res) => {
  const category = findCategoryByIdOrSlug(req.params.id);
  if (!category) {
    throw ApiError.notFound('Category not found', 'CATEGORY_NOT_FOUND');
  }

  const subcategories = queryAll(
    `SELECT sc.*,
            (SELECT COUNT(*) FROM ads a WHERE a.subcategory_id = sc.id AND a.status = 'active') AS ads_count
     FROM subcategories sc
     WHERE sc.category_id = ?
     ORDER BY sc.name ASC`,
    [category.id]
  );

  return sendSuccess(res, {
    message: 'Category retrieved successfully',
    data: serializeCategory(category, subcategories.map(serializeSubcategory)),
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon } = req.body;
  const slug = slugify(name);

  if (!slug) {
    throw ApiError.badRequest('Category name must contain alphanumeric characters', undefined, 'INVALID_NAME');
  }

  const existing = queryOne('SELECT id FROM categories WHERE slug = ? OR lower(name) = lower(?)', [
    slug,
    name,
  ]);
  if (existing) {
    throw ApiError.conflict('A category with this name already exists', 'CATEGORY_EXISTS');
  }

  const result = execute(
    'INSERT INTO categories (name, slug, description, icon) VALUES (?, ?, ?, ?)',
    [name, slug, description || '', icon || '']
  );

  const category = queryOne('SELECT *, 0 AS ads_count FROM categories WHERE id = ?', [
    result.lastInsertRowid,
  ]);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Category created successfully',
    data: serializeCategory(category, []),
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = queryOne('SELECT * FROM categories WHERE id = ?', [id]);
  if (!existing) {
    throw ApiError.notFound('Category not found', 'CATEGORY_NOT_FOUND');
  }

  const setClauses = [];
  const params = [];

  if (req.body.name !== undefined) {
    const slug = slugify(req.body.name);
    if (!slug) {
      throw ApiError.badRequest('Category name must contain alphanumeric characters', undefined, 'INVALID_NAME');
    }
    const dup = queryOne(
      'SELECT id FROM categories WHERE (slug = ? OR lower(name) = lower(?)) AND id != ?',
      [slug, req.body.name, id]
    );
    if (dup) {
      throw ApiError.conflict('Another category with this name already exists', 'CATEGORY_EXISTS');
    }
    setClauses.push('name = ?', 'slug = ?');
    params.push(req.body.name, slug);
  }

  if (req.body.description !== undefined) {
    setClauses.push('description = ?');
    params.push(req.body.description);
  }

  if (req.body.icon !== undefined) {
    setClauses.push('icon = ?');
    params.push(req.body.icon);
  }

  setClauses.push("updated_at = datetime('now')");
  params.push(id);

  execute(`UPDATE categories SET ${setClauses.join(', ')} WHERE id = ?`, params);

  const updated = queryOne(
    `SELECT c.*,
            (SELECT COUNT(*) FROM ads a WHERE a.category_id = c.id AND a.status = 'active') AS ads_count
     FROM categories c
     WHERE c.id = ?`,
    [id]
  );

  return sendSuccess(res, {
    message: 'Category updated successfully',
    data: serializeCategory(updated),
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = queryOne('SELECT id FROM categories WHERE id = ?', [id]);
  if (!existing) {
    throw ApiError.notFound('Category not found', 'CATEGORY_NOT_FOUND');
  }

  const adCount = queryOne('SELECT COUNT(*) AS count FROM ads WHERE category_id = ?', [id]);
  if (Number(adCount.count) > 0) {
    throw ApiError.conflict(
      'Cannot delete category while ads are assigned to it. Move or delete those ads first.',
      'CATEGORY_IN_USE'
    );
  }

  execute('DELETE FROM categories WHERE id = ?', [id]);

  return sendSuccess(res, {
    message: 'Category deleted successfully',
    data: { id },
  });
});

export const listSubcategories = asyncHandler(async (req, res) => {
  const { categoryId } = req.params;
  const category = queryOne('SELECT id, name, slug FROM categories WHERE id = ?', [categoryId]);
  if (!category) {
    throw ApiError.notFound('Category not found', 'CATEGORY_NOT_FOUND');
  }

  const subcategories = queryAll(
    `SELECT sc.*,
            (SELECT COUNT(*) FROM ads a WHERE a.subcategory_id = sc.id AND a.status = 'active') AS ads_count
     FROM subcategories sc
     WHERE sc.category_id = ?
     ORDER BY sc.name ASC`,
    [categoryId]
  );

  return sendSuccess(res, {
    message: 'Subcategories retrieved successfully',
    data: {
      category,
      subcategories: subcategories.map(serializeSubcategory),
    },
  });
});

export const createSubcategory = asyncHandler(async (req, res) => {
  const { categoryId } = req.params;
  const { name, description } = req.body;

  const category = queryOne('SELECT id, name FROM categories WHERE id = ?', [categoryId]);
  if (!category) {
    throw ApiError.notFound('Parent category not found', 'CATEGORY_NOT_FOUND');
  }

  const slug = slugify(`${category.name}-${name}`);
  const dup = queryOne(
    'SELECT id FROM subcategories WHERE slug = ? OR (category_id = ? AND lower(name) = lower(?))',
    [slug, categoryId, name]
  );
  if (dup) {
    throw ApiError.conflict(
      'A subcategory with this name already exists in this category',
      'SUBCATEGORY_EXISTS'
    );
  }

  const result = execute(
    'INSERT INTO subcategories (category_id, name, slug, description) VALUES (?, ?, ?, ?)',
    [categoryId, name, slug, description || '']
  );

  const subcategory = queryOne('SELECT *, 0 AS ads_count FROM subcategories WHERE id = ?', [
    result.lastInsertRowid,
  ]);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subcategory created successfully',
    data: serializeSubcategory(subcategory),
  });
});

export const updateSubcategory = asyncHandler(async (req, res) => {
  const { categoryId, subcategoryId } = req.params;

  const category = queryOne('SELECT id, name FROM categories WHERE id = ?', [categoryId]);
  if (!category) {
    throw ApiError.notFound('Category not found', 'CATEGORY_NOT_FOUND');
  }

  const existing = queryOne(
    'SELECT * FROM subcategories WHERE id = ? AND category_id = ?',
    [subcategoryId, categoryId]
  );
  if (!existing) {
    throw ApiError.notFound('Subcategory not found in this category', 'SUBCATEGORY_NOT_FOUND');
  }

  const setClauses = [];
  const params = [];

  if (req.body.name !== undefined) {
    const slug = slugify(`${category.name}-${req.body.name}`);
    const dup = queryOne(
      'SELECT id FROM subcategories WHERE (slug = ? OR (category_id = ? AND lower(name) = lower(?))) AND id != ?',
      [slug, categoryId, req.body.name, subcategoryId]
    );
    if (dup) {
      throw ApiError.conflict(
        'Another subcategory with this name already exists in this category',
        'SUBCATEGORY_EXISTS'
      );
    }
    setClauses.push('name = ?', 'slug = ?');
    params.push(req.body.name, slug);
  }

  if (req.body.description !== undefined) {
    setClauses.push('description = ?');
    params.push(req.body.description);
  }

  setClauses.push("updated_at = datetime('now')");
  params.push(subcategoryId, categoryId);

  execute(
    `UPDATE subcategories SET ${setClauses.join(', ')} WHERE id = ? AND category_id = ?`,
    params
  );

  const updated = queryOne(
    `SELECT sc.*,
            (SELECT COUNT(*) FROM ads a WHERE a.subcategory_id = sc.id AND a.status = 'active') AS ads_count
     FROM subcategories sc
     WHERE sc.id = ?`,
    [subcategoryId]
  );

  return sendSuccess(res, {
    message: 'Subcategory updated successfully',
    data: serializeSubcategory(updated),
  });
});

export const deleteSubcategory = asyncHandler(async (req, res) => {
  const { categoryId, subcategoryId } = req.params;
  const existing = queryOne(
    'SELECT id FROM subcategories WHERE id = ? AND category_id = ?',
    [subcategoryId, categoryId]
  );
  if (!existing) {
    throw ApiError.notFound('Subcategory not found in this category', 'SUBCATEGORY_NOT_FOUND');
  }

  execute('DELETE FROM subcategories WHERE id = ? AND category_id = ?', [
    subcategoryId,
    categoryId,
  ]);

  return sendSuccess(res, {
    message: 'Subcategory deleted successfully',
    data: { id: subcategoryId, categoryId },
  });
});
