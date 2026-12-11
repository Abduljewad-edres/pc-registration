import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = errors[0]?.message || 'Validation failed';
    details = errors;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid record identifier format.';
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || {});
    if (duplicateFields.includes('serialNumber')) {
      message = 'A computer with this serial number is already registered in the system.';
    } else if (duplicateFields.includes('universityId')) {
      const isRegistrationCollection = String(err.message || '').toLowerCase().includes('pcregistrations');
      message = isRegistrationCollection
        ? 'A personal computer is already registered under this University ID. Only one PC is allowed per University ID.'
        : 'An account with this University ID already exists.';
    } else if (duplicateFields.includes('email')) {
      message = 'An account with this email address already exists.';
    } else if (duplicateFields.includes('registrationId')) {
      message = 'Registration ID conflict detected. Please retry.';
    } else {
      message = 'Duplicate record detected.';
    }
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('Unhandled API Error:', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { errors: details } : {}),
  });
}
