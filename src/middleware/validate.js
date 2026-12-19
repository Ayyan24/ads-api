import { ApiError } from '../utils/ApiError.js';

export function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    try {
      if (params) {
        req.params = params.parse(req.params);
      }
      if (query) {
        req.query = query.parse(req.query);
      }
      if (body) {
        req.body = body.parse(req.body);
      }
      return next();
    } catch (err) {
      if (err.name === 'ZodError') {
        const details = err.issues.map((issue) => ({
          field: issue.path.join('.') || 'root',
          message: issue.message,
        }));
        return next(ApiError.badRequest('Validation failed', details, 'VALIDATION_ERROR'));
      }
      return next(err);
    }
  };
}
