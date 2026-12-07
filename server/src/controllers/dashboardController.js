const Booking = require('../models/Booking')
const Complaint = require('../models/Complaint')
const { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } = require('../models/Complaint')
const Resource = require('../models/Resource')
const User = require('../models/User')
const { appCache } = require('../utils/cache')

async function getDashboardStats(req, res) {
  const { _id, role, department } = req.user
  const cacheKey =
    role === 'admin'
      ? 'dashboard:admin'
      : role === 'faculty'
        ? `dashboard:faculty:${department}`
        : `dashboard:student:${_id}`

  const cached = appCache.get(cacheKey)
  if (cached) {
    return res.json({
      success: true,
      cached: true,
      data: cached,
    })
  }

  const complaintMatch =
    role === 'student'
      ? { createdBy: _id }
      : role === 'faculty'
        ? { department }
        : {}

  const bookingMatch = role === 'student' ? { userId: _id } : {}

  const [
    totalComplaints,
    resolvedComplaints,
    pendingBookings,
    approvedBookings,
    categoryAgg,
    statusAgg,
    recentComplaints,
    activeUsers,
    availableResources,
    totalResources,
  ] = await Promise.all([
    Complaint.countDocuments(complaintMatch),
    Complaint.countDocuments({ ...complaintMatch, status: 'Resolved' }),
    Booking.countDocuments({ ...bookingMatch, status: 'Pending' }),
    Booking.countDocuments({ ...bookingMatch, status: 'Approved' }),
    Complaint.aggregate([
      { $match: complaintMatch },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: complaintMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Complaint.find(complaintMatch)
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('createdBy', 'name role')
      .lean(),
    role === 'admin' ? User.countDocuments({ isActive: true }) : Promise.resolve(0),
    Resource.countDocuments({ availability: true }),
    Resource.countDocuments(),
  ])

  const pendingComplaints = totalComplaints - resolvedComplaints

  const categoryMap = Object.fromEntries(categoryAgg.map((c) => [c._id, c.count]))
  const complaintsByCategory = COMPLAINT_CATEGORIES.map((cat) => ({
    label: cat,
    count: categoryMap[cat] || 0,
  }))

  const statusMap = Object.fromEntries(statusAgg.map((s) => [s._id, s.count]))
  const complaintsByStatus = COMPLAINT_STATUSES.map((st) => ({
    status: st,
    count: statusMap[st] || 0,
  }))

  const payload = {
    summary: {
      totalComplaints,
      pendingRequests: pendingComplaints + pendingBookings,
      resolvedRequests: resolvedComplaints + approvedBookings,
      resolvedComplaints,
      pendingBookings,
      approvedBookings,
      activeUsers,
      availableResources,
      totalResources,
    },
    complaintsByCategory,
    complaintsByStatus,
    recentComplaints,
  }

  appCache.set(cacheKey, payload)

  return res.json({
    success: true,
    cached: false,
    data: payload,
  })
}

module.exports = { getDashboardStats }
