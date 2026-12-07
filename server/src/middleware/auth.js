const jwt = require('jsonwebtoken')
const User = require('../models/User')

function getJwtSecret() {
  return process.env.JWT_SECRET || 'campus360_dev_jwt_secret_change_in_production'
}

async function protect(req, res, next) {
  const authHeader = req.headers.authorization || ''
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Missing Bearer token.',
    })
  }

  const token = authHeader.slice(7).trim()
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token is empty.',
    })
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret())
    const user = await User.findById(decoded.id)

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists.',
      })
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated by an administrator.',
      })
    }

    req.user = user
    return next()
  } catch (err) {
    return res.status(401).json({
      success: false,
      message:
        err.name === 'TokenExpiredError'
          ? 'Session expired. Please sign in again.'
          : 'Invalid authentication token.',
    })
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      })
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user.role}' is not authorized for this resource.`,
      })
    }

    return next()
  }
}

module.exports = { protect, authorize, getJwtSecret }
