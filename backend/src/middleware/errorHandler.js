// "products_stock_count_check" is about the "stock count"
const fieldOf = ({ table, column, constraint }) =>
  (column || constraint?.replace(`${table}_`, '').replace(/_(check|key|fkey)$/, '') || 'value')
    .replace(/_/g, ' ');
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// https://www.postgresql.org/docs/current/errcodes-appendix.html
const invalid = (field) => `Invalid ${field}`;
const DATABASE_ERRORS = {
  23505: (field) => `${capital(field)} already exists`,
  23502: (field) => `${capital(field)} is required`,
  23514: invalid,
  23503: invalid,
  '22P02': invalid, // not a number, id or true/false
  22003: invalid, // number too large
  22007: invalid, // not a date
  22008: invalid, // impossible date
  22021: invalid, // broken text
};

const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';
  let code = err.code || 'INTERNAL_ERROR';

  // The database checks every value (see config/schema.sql)
  const describe = DATABASE_ERRORS[err.code];
  if (describe) {
    message = describe(fieldOf(err));
    statusCode = 400;
    code = 'INVALID_VALUE';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    message = 'Invalid token';
    statusCode = 401;
    code = 'INVALID_TOKEN';
  }
  if (err.name === 'TokenExpiredError') {
    message = 'Token expired, please login again';
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
};

module.exports = errorHandler;
