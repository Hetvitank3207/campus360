const Notification = require('../models/Notification')

async function listNotifications(req, res) {
  const { unreadOnly, limit = 30 } = req.query
  const filter = { userId: req.user._id }
  if (unreadOnly === 'true') filter.isRead = false

  const limitNum = Math.min(100, Math.max(1, Number(limit) || 30))

  const [items, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(limitNum),
    Notification.countDocuments({ userId: req.user._id, isRead: false }),
  ])

  return res.json({
    success: true,
    unreadCount,
    data: items,
  })
}

async function markAsRead(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { new: true }
  )

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found.',
    })
  }

  return res.json({
    success: true,
    data: notification,
  })
}

async function markAllAsRead(req, res) {
  await Notification.updateMany(
    { userId: req.user._id, isRead: false },
    { isRead: true }
  )

  return res.json({
    success: true,
    message: 'All notifications marked as read.',
  })
}

module.exports = {
  listNotifications,
  markAsRead,
  markAllAsRead,
}
