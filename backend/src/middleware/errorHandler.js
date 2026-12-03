export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      error: 'ValidationError',
      message: messages.join('; ') || 'Validation failed.',
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'BadRequest',
      message: `Invalid ${err.path || 'identifier'}: ${err.value}`,
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      error: 'Conflict',
      message: `A record with that ${field} already exists.`,
    });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) {
    console.error('[AKWANTU Error]', {
      status,
      name: err.name,
      code: err.code,
      message: err.message,
    });
  }

  const exposeMessage = Boolean(err.expose) || status < 500 || process.env.NODE_ENV !== 'production';
  const message = exposeMessage
    ? err.message || 'Internal Server Error'
    : 'Internal Server Error';

  return res.status(status).json({
    error: err.name || 'Error',
    message,
  });
}
