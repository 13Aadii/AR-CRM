const { logger } = require('../common/logger');

function errorHandler(err, req, res, _next) {
  if (err.name === 'ZodError') {
    const list = err.issues || err.errors || [];
    return res.status(400).json({
      error: list[0]?.message || 'Validation failed',
      details: list.map((e) => ({ path: (e.path || []).join('.'), message: e.message })),
    });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({
      error: 'A record with this vehicle number or identifier already exists.',
    });
  }

  logger.error('API request error', {
    method: req.method,
    path: req.originalUrl,
    statusCode: err.statusCode || 500,
    error: err.message,
    stack: err.stack,
  });
  return res.status(err.statusCode || 500).json({
    error: err.statusCode && err.statusCode < 500 ? err.message : 'Internal server error',
  });
}

module.exports = { errorHandler };
