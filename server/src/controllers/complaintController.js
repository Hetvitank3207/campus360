const Complaint = require('../models/Complaint')
const { eventBus } = require('../events/eventBus')
const { appCache } = require('../utils/cache')

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function listComplaints(req, res) {
  const {
    page = 1,
    limit = 10,
    search = '',
    category,
    priority,
    status,
    mine,
  } = req.query

  const filter = {}
  if (mine === 'true') {
    filter.createdBy = req.user._id
  }
  if (category && category !== 'All') filter.category = category
  if (priority && priority !== 'All') filter.priority = priority
  if (status && status !== 'All') filter.status = status

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i')
    filter.$or = [
      { ticketCode: regex },
      { title: regex },
      { location: regex },
      { assignedStaffName: regex },
    ]
  }

  const pageNum = Math.max(1, Number(page) || 1)
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10))
  const skip = (pageNum - 1) * limitNum

  const [items, total] = await Promise.all([
    Complaint.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role'),
    Complaint.countDocuments(filter),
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

async function getComplaint(req, res) {
  const complaint = await Complaint.findById(req.params.id)
    .populate('createdBy', 'name email role department')
    .populate('assignedTo', 'name email role')

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found.',
    })
  }

  return res.json({ success: true, data: complaint })
}

async function createComplaint(req, res) {
  const { title, description, category, priority, location, department } =
    req.body

  const complaint = await Complaint.create({
    title,
    description,
    category,
    priority,
    location,
    department: department || req.user.department || 'General',
    createdBy: req.user._id,
  })

  await complaint.populate('createdBy', 'name email role department')
  appCache.invalidatePrefix('dashboard:')
  eventBus.emit('complaintCreated', {
    complaint,
    reporterName: req.user.name,
  })

  return res.status(201).json({
    success: true,
    data: complaint,
  })
}

async function updateComplaint(req, res) {
  const complaint = await Complaint.findById(req.params.id)
  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found.',
    })
  }

  const isAdmin = req.user.role === 'admin'
  const isOwner = complaint.createdBy.toString() === req.user._id.toString()

  if (!isAdmin && (!isOwner || complaint.status !== 'Open')) {
    return res.status(403).json({
      success: false,
      message:
        'Only administrators can modify active tickets, or owners while status is Open.',
    })
  }

  const previousStatus = complaint.status
  const allowedOwnerFields = [
    'title',
    'description',
    'category',
    'priority',
    'location',
  ]
  for (const field of allowedOwnerFields) {
    if (req.body[field] !== undefined) {
      complaint[field] = req.body[field]
    }
  }

  if (isAdmin) {
    if (req.body.status !== undefined) complaint.status = req.body.status
    if (req.body.assignedTo !== undefined) {
      complaint.assignedTo = req.body.assignedTo || null
    }
    if (req.body.assignedStaffName !== undefined) {
      complaint.assignedStaffName = req.body.assignedStaffName
    }
  }

  await complaint.save()
  await complaint.populate([
    { path: 'createdBy', select: 'name email role department' },
    { path: 'assignedTo', select: 'name email role' },
  ])

  appCache.invalidatePrefix('dashboard:')

  if (complaint.status !== previousStatus) {
    eventBus.emit('complaintStatusChanged', {
      complaint,
      previousStatus,
      newStatus: complaint.status,
    })
  }

  return res.json({
    success: true,
    data: complaint,
  })
}

async function deleteComplaint(req, res) {
  const complaint = await Complaint.findById(req.params.id)
  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found.',
    })
  }

  const isAdmin = req.user.role === 'admin'
  const isOwner = complaint.createdBy.toString() === req.user._id.toString()

  if (!isAdmin && (!isOwner || complaint.status !== 'Open')) {
    return res.status(403).json({
      success: false,
      message: 'You do not have permission to delete this complaint.',
    })
  }

  await complaint.deleteOne()
  appCache.invalidatePrefix('dashboard:')

  return res.json({
    success: true,
    message: 'Complaint deleted successfully.',
  })
}

module.exports = {
  listComplaints,
  getComplaint,
  createComplaint,
  updateComplaint,
  deleteComplaint,
}
