const mongoose = require('mongoose')

const COMPLAINT_CATEGORIES = ['Electricity', 'Wi-Fi', 'Classroom', 'Cleaning']
const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Critical']
const COMPLAINT_STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved']

const complaintSchema = new mongoose.Schema(
  {
    ticketCode: {
      type: String,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      enum: {
        values: COMPLAINT_CATEGORIES,
        message: 'Category must be Electricity, Wi-Fi, Classroom, or Cleaning',
      },
      required: [true, 'Category is required'],
    },
    priority: {
      type: String,
      enum: {
        values: COMPLAINT_PRIORITIES,
        message: 'Priority must be Low, Medium, High, or Critical',
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: COMPLAINT_STATUSES,
        message: 'Status must be Open, Assigned, In Progress, or Resolved',
      },
      default: 'Open',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    department: {
      type: String,
      trim: true,
      default: 'General',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter reference (createdBy) is required'],
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedStaffName: {
      type: String,
      trim: true,
      default: '',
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

complaintSchema.index({ createdBy: 1, createdAt: -1 })
complaintSchema.index({ category: 1, status: 1, priority: 1 })
complaintSchema.index({ department: 1, status: 1 })
complaintSchema.index({ createdAt: -1 })

complaintSchema.pre('validate', function () {
  if (!this.ticketCode) {
    this.ticketCode = `CMP-${Math.floor(1000 + Math.random() * 9000)}`
  }
})

module.exports = mongoose.model('Complaint', complaintSchema)
module.exports.COMPLAINT_CATEGORIES = COMPLAINT_CATEGORIES
module.exports.COMPLAINT_PRIORITIES = COMPLAINT_PRIORITIES
module.exports.COMPLAINT_STATUSES = COMPLAINT_STATUSES
