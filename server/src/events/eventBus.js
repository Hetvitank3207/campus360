const { EventEmitter } = require('events')
const Notification = require('../models/Notification')
const User = require('../models/User')

class CampusEventBus extends EventEmitter {
  constructor() {
    super()
    this.metrics = {
      emitted: 0,
      processed: 0,
      failed: 0,
      lastEvent: null,
      lastProcessedAt: null,
    }
  }

  emit(eventName, ...args) {
    if (eventName !== 'newListener' && eventName !== 'removeListener') {
      this.metrics.emitted += 1
      this.metrics.lastEvent = eventName
    }
    return super.emit(eventName, ...args)
  }

  getMetrics() {
    return { ...this.metrics }
  }
}

const eventBus = new CampusEventBus()

function enqueueBackgroundTask(taskName, fn) {
  setImmediate(async () => {
    try {
      await fn()
      eventBus.metrics.processed += 1
      eventBus.metrics.lastProcessedAt = new Date().toISOString()
    } catch (err) {
      eventBus.metrics.failed += 1
      console.error(`[AsyncEvent:${taskName}] failed:`, err.message)
    }
  })
}

eventBus.on('complaintCreated', ({ complaint, reporterName }) => {
  enqueueBackgroundTask('complaintCreated', async () => {
    const admins = await User.find({ role: 'admin', isActive: true })
      .select('_id')
      .lean()
    if (!admins.length) return

    const docs = admins.map((admin) => ({
      userId: admin._id,
      type: 'complaint',
      message: `New ${complaint.priority} complaint ${complaint.ticketCode}: "${complaint.title}" reported by ${reporterName}.`,
      metadata: { complaintId: complaint._id, ticketCode: complaint.ticketCode },
    }))
    await Notification.insertMany(docs)
  })
})

eventBus.on(
  'complaintStatusChanged',
  ({ complaint, previousStatus, newStatus }) => {
    enqueueBackgroundTask('complaintStatusChanged', async () => {
      if (!complaint.createdBy) return
      await Notification.create({
        userId: complaint.createdBy,
        type: 'complaint',
        message: `Complaint ${complaint.ticketCode} ("${complaint.title}") status changed from ${previousStatus} to ${newStatus}.`,
        metadata: { complaintId: complaint._id, status: newStatus },
      })
    })
  }
)

eventBus.on('bookingRequested', ({ booking, resourceName, requesterName }) => {
  enqueueBackgroundTask('bookingRequested', async () => {
    const reviewers = await User.find({
      role: { $in: ['faculty', 'admin'] },
      isActive: true,
    })
      .select('_id')
      .lean()
    if (!reviewers.length) return

    const docs = reviewers.map((reviewer) => ({
      userId: reviewer._id,
      type: 'booking',
      message: `Booking ${booking.bookingCode} for ${resourceName} by ${requesterName} requires approval.`,
      metadata: { bookingId: booking._id, resourceId: booking.resourceId },
    }))
    await Notification.insertMany(docs)
  })
})

eventBus.on('bookingStatusChanged', ({ booking, resourceName, status }) => {
  enqueueBackgroundTask('bookingStatusChanged', async () => {
    if (!booking.userId) return
    await Notification.create({
      userId: booking.userId,
      type: 'booking',
      message: `Your booking ${booking.bookingCode} for ${resourceName} was ${status}.`,
      metadata: { bookingId: booking._id, status },
    })
  })
})

module.exports = { eventBus }
