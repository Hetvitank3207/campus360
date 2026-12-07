const Resource = require('../models/Resource')
const { appCache } = require('../utils/cache')

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function listResources(req, res) {
  const { page = 1, limit = 20, search = '', type, availability } = req.query
  const filter = {}

  if (type && type !== 'All') filter.type = type
  if (availability === 'true') filter.availability = true
  if (availability === 'false') filter.availability = false

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i')
    filter.$or = [{ name: regex }, { location: regex }, { department: regex }]
  }

  const pageNum = Math.max(1, Number(page) || 1)
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20))
  const skip = (pageNum - 1) * limitNum

  const [items, total] = await Promise.all([
    Resource.find(filter).sort({ name: 1 }).skip(skip).limit(limitNum),
    Resource.countDocuments(filter),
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

async function createResource(req, res) {
  const { name, type, location, capacity, availability, department } = req.body
  const resource = await Resource.create({
    name,
    type,
    location,
    capacity,
    availability,
    department,
  })
  appCache.invalidatePrefix('dashboard:')
  return res.status(201).json({ success: true, data: resource })
}

async function updateResource(req, res) {
  const resource = await Resource.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  )
  if (!resource) {
    return res.status(404).json({
      success: false,
      message: 'Resource not found.',
    })
  }
  appCache.invalidatePrefix('dashboard:')
  return res.json({ success: true, data: resource })
}

async function deleteResource(req, res) {
  const resource = await Resource.findByIdAndDelete(req.params.id)
  if (!resource) {
    return res.status(404).json({
      success: false,
      message: 'Resource not found.',
    })
  }
  appCache.invalidatePrefix('dashboard:')
  return res.json({
    success: true,
    message: 'Resource deleted successfully.',
  })
}

module.exports = {
  listResources,
  createResource,
  updateResource,
  deleteResource,
}
