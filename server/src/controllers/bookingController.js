const Booking = require('../models/Booking')
const Resource = require('../models/Resource')
const { eventBus } = require('../events/eventBus')
const { appCache } = require('../utils/cache')

async function findConflictingBooking(
  resourceId,
  startTime,
  endTime,
  excludeBookingId = null
) {
  const query = {
    resourceId,
    status: 'Approved',
    startTime: { $lt: new Date(endTime) },
    endTime: { $gt: new Date(startTime) },
  }
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId }
  }
  return Booking.findOne(query).populate('userId', 'name email')
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function listBookings(req, res) {
  const { page = 1, limit = 10, status, resourceId, search = '' } = req.query
  const filter = {}

  if (req.user.role === 'student') {
    filter.userId = req.user._id
  }
  if (status && status !== 'All') filter.status = status
  if (resourceId) filter.resourceId = resourceId

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i')
    const matchingResources = await Resource.find({ name: regex })
      .select('_id')
      .lean()
    const resourceIds = matchingResources.map((r) => r._id)
    filter.$or = [
      { bookingCode: regex },
      { purpose: regex },
      { department: regex },
      ...(resourceIds.length ? [{ resourceId: { $in: resourceIds } }] : []),
    ]
  }

  const pageNum = Math.max(1, Number(page) || 1)
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10))
  const skip = (pageNum - 1) * limitNum

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('resourceId', 'name type location')
      .populate('userId', 'name email role department')
      .populate('reviewedBy', 'name role'),
    Booking.countDocuments(filter),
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

async function createBooking(req, res) {
  const { resourceId, purpose, startTime, endTime } = req.body

  const resource = await Resource.findById(resourceId)
  if (!resource) {
    return res.status(404).json({
      success: false,
      message: 'Selected resource not found.',
    })
  }
  if (!resource.availability) {
    return res.status(400).json({
      success: false,
      message: 'Selected resource is currently unavailable for booking.',
    })
  }

  const start = new Date(startTime)
  const end = new Date(endTime)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return res.status(400).json({
      success: false,
      message: 'End time must be strictly after start time.',
    })
  }

  const conflict = await findConflictingBooking(resourceId, start, end)
  if (conflict) {
    return res.status(409).json({
      success: false,
      message: `Double-booking prevented: overlaps with approved booking ${conflict.bookingCode}.`,
    })
  }

  const booking = await Booking.create({
    resourceId,
    userId: req.user._id,
    department: req.user.department || resource.department,
    purpose,
    startTime: start,
    endTime: end,
  })

  await booking.populate([
    { path: 'resourceId', select: 'name type location' },
    { path: 'userId', select: 'name email role department' },
  ])

  appCache.invalidatePrefix('dashboard:')
  eventBus.emit('bookingRequested', {
    booking,
    resourceName: resource.name,
    requesterName: req.user.name,
  })

  return res.status(201).json({
    success: true,
    data: booking,
  })
}

async function updateBookingStatus(req, res) {
  const { status } = req.body
  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Status must be Approved or Rejected.',
    })
  }

  const booking = await Booking.findById(req.params.id).populate(
    'resourceId',
    'name type location'
  )
  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Booking not found.',
    })
  }

  if (status === 'Approved') {
    const conflict = await findConflictingBooking(
      booking.resourceId._id,
      booking.startTime,
      booking.endTime,
      booking._id
    )
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: `Cannot approve: overlaps with already approved booking ${conflict.bookingCode}.`,
      })
    }
  }

  booking.status = status
  booking.reviewedBy = req.user._id
  await booking.save()
  await booking.populate('userId', 'name email role department')

  appCache.invalidatePrefix('dashboard:')
  eventBus.emit('bookingStatusChanged', {
    booking,
    resourceName: booking.resourceId?.name || 'Resource',
    status,
  })

  return res.json({
    success: true,
    data: booking,
  })
}

module.exports = {
  listBookings,
  createBooking,
  updateBookingStatus,
}
