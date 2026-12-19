export function sendSuccess(res, { statusCode = 200, message = 'Success', data = null, meta = undefined } = {}) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

export function sendPaginated(
  res,
  { statusCode = 200, message = 'Success', data = [], page, limit, total, filters = undefined } = {}
) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const payload = {
    success: true,
    message,
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
  if (filters !== undefined) {
    payload.filters = filters;
  }
  return res.status(statusCode).json(payload);
}
