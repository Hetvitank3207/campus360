const User = require('../models/User')
const { appCache } = require('../utils/cache')

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function listUsers(req, res) {
  const { page = 1, limit = 10, search = '', role, isActive } = req.query
  const filter = {}

  if (role && role !== 'All') filter.role = role
  if (isActive === 'true') filter.isActive = true
  if (isActive === 'false') filter.isActive = false

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i')
    filter.$or = [{ name: regex }, { email: regex }, { department: regex }]
  }

  const pageNum = Math.max(1, Number(page) || 1)
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10))
  const skip = (pageNum - 1) * limitNum

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    User.countDocuments(filter),
  ])

  return res.json({
    success: true,
    data: items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  })
}

async function toggleUserStatus(req, res) {
  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({
      success: false,
      message: 'Administrators cannot deactivate their own active session.',
    })
  }

  const user = await User.findById(req.params.id)
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found.',
    })
  }

  user.isActive =
    typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive
  await user.save()

  appCache.invalidatePrefix('dashboard:')

  return res.json({
    success: true,
    data: user,
  })
}

async function updateUserRole(req, res) {
  const { role } = req.body
  if (!['student', 'faculty', 'admin'].includes(role)) {
    return res.status(400).json({
      success: false,
      message: 'Role must be student, faculty, or admin.',
    })
  }

  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({
      success: false,
      message: 'You cannot change your own role while signed in.',
    })
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  )

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found.',
    })
  }

  appCache.invalidatePrefix('dashboard:')

  return res.json({
    success: true,
    data: user,
  })
}

module.exports = {
  listUsers,
  toggleUserStatus,
  updateUserRole,
}
