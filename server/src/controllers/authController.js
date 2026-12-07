const jwt = require('jsonwebtoken')
const User = require('../models/User')
const { getJwtSecret } = require('../middleware/auth')
const { appCache } = require('../utils/cache')

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })
}

async function register(req, res) {
  const { name, email, password, role, department } = req.body

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and password are required.',
    })
  }

  const existing = await User.findOne({ email: email.toLowerCase().trim() })
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
    })
  }

  const allowedRoles = ['student', 'faculty', 'admin']
  const safeRole = allowedRoles.includes(role) ? role : 'student'

  const user = await User.create({
    name,
    email,
    password,
    role: safeRole,
    department: department || 'Computer Science',
  })

  appCache.invalidatePrefix('dashboard:')
  const token = signToken(user)

  return res.status(201).json({
    success: true,
    token,
    user,
  })
}

async function login(req, res) {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.',
    })
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    '+password'
  )

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    })
  }

  if (!user.isActive) {
    return res.status(403).json({
      success: false,
      message: 'This account has been deactivated by an administrator.',
    })
  }

  const token = signToken(user)
  const userObj = user.toJSON()

  return res.json({
    success: true,
    token,
    user: userObj,
  })
}

async function getMe(req, res) {
  return res.json({
    success: true,
    user: req.user,
  })
}

module.exports = { register, login, getMe }
