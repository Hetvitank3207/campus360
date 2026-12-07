function notFound(req, res, _next) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal Server Error'

  if (err.name === 'ValidationError') {
    statusCode = 400
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ')
  } else if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid identifier format for ${err.path}`
  } else if (err.code === 11000) {
    statusCode = 409
    const field = Object.keys(err.keyPattern || {})[0] || 'field'
    message = `Duplicate value for ${field}. Please use a unique value.`
  }

  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) {
    console.error('[ServerError]', err)
  }

  res.status(statusCode).json({
    success: false,
    message,
  })
}

module.exports = { notFound, errorHandler }
