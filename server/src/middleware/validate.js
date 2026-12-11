import { AppError } from '../utils/AppError.js';

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new AppError(errors[0]?.message || 'Validation failed', 400, errors));
    }
    req.validatedBody = result.data;
    return next();
  };
}
