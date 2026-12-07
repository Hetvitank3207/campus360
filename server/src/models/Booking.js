const mongoose = require('mongoose')

const BOOKING_STATUSES = ['Pending', 'Approved', 'Rejected']

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      unique: true,
      index: true,
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: [true, 'Resource reference (resourceId) is required'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference (userId) is required'],
    },
    department: {
      type: String,
      trim: true,
      default: 'General',
    },
    purpose: {
      type: String,
      required: [true, 'Booking purpose is required'],
      trim: true,
      maxlength: [300, 'Purpose cannot exceed 300 characters'],
    },
    startTime: {
      type: Date,
      required: [true, 'Start time is required'],
    },
    endTime: {
      type: Date,
      required: [true, 'End time is required'],
      validate: {
        validator(value) {
          return !this.startTime || value > this.startTime
        },
        message: 'End time must be after start time',
      },
    },
    status: {
      type: String,
      enum: {
        values: BOOKING_STATUSES,
        message: 'Status must be Pending, Approved, or Rejected',
      },
      default: 'Pending',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v
        return ret
      },
    },
  }
)

// Compound index for fast double-booking overlap queries on a resource
bookingSchema.index({ resourceId: 1, status: 1, startTime: 1, endTime: 1 })
bookingSchema.index({ userId: 1, createdAt: -1 })

bookingSchema.pre('validate', function () {
  if (!this.bookingCode) {
    this.bookingCode = `BKG-${Math.floor(1000 + Math.random() * 9000)}`
  }
})

module.exports = mongoose.model('Booking', bookingSchema)
module.exports.BOOKING_STATUSES = BOOKING_STATUSES
