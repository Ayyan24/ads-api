export function serializeUser(row, { includePrivate = true } = {}) {
  if (!row) return null;
  const base = {
    id: row.id,
    name: row.name,
    location: row.location || '',
    bio: row.bio || '',
    avatarUrl: row.avatar_url || '',
    createdAt: row.created_at,
  };
  if (includePrivate) {
    return {
      ...base,
      email: row.email,
      role: row.role,
      phone: row.phone || '',
      updatedAt: row.updated_at,
    };
  }
  return base;
}

export function serializeCategory(row, subcategories = undefined) {
  if (!row) return null;
  const obj = {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || '',
    icon: row.icon || '',
    adsCount: row.ads_count !== undefined ? Number(row.ads_count) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (subcategories !== undefined) {
    obj.subcategories = subcategories;
  }
  return obj;
}

export function serializeSubcategory(row) {
  if (!row) return null;
  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    slug: row.slug,
    description: row.description || '',
    adsCount: row.ads_count !== undefined ? Number(row.ads_count) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function serializeAd(row) {
  if (!row) return null;
  let images = [];
  try {
    images = Array.isArray(row.images) ? row.images : JSON.parse(row.images || '[]');
  } catch {
    images = [];
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    price: Number(row.price),
    currency: row.currency,
    condition: row.condition,
    location: row.location,
    contactPhone: row.contact_phone || '',
    images,
    status: row.status,
    views: Number(row.views || 0),
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id ?? null,
    category:
      row.category_name !== undefined
        ? {
            id: row.category_id,
            name: row.category_name,
            slug: row.category_slug,
          }
        : undefined,
    subcategory:
      row.subcategory_id && row.subcategory_name !== undefined
        ? {
            id: row.subcategory_id,
            name: row.subcategory_name,
            slug: row.subcategory_slug,
          }
        : null,
    seller:
      row.seller_name !== undefined
        ? {
            id: row.user_id,
            name: row.seller_name,
            location: row.seller_location || '',
            avatarUrl: row.seller_avatar_url || '',
          }
        : undefined,
    favoritesCount: row.favorites_count !== undefined ? Number(row.favorites_count) : undefined,
    isFavorited: row.is_favorited !== undefined ? Boolean(row.is_favorited) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
