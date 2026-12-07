const mongoose = require('mongoose')

const RESOURCE_TYPES = ['Projector', 'Lab', 'Classroom', 'Equipment']

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Resource name is required'],
      trim: true,
      maxlength: [120, 'Resource name cannot exceed 120 characters'],
    },
    type: {
      type: String,
      enum: {
        values: RESOURCE_TYPES,
        message: 'Type must be Projector, Lab, Classroom, or Equipment',
      },
      required: [true, 'Resource type is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
    },
    capacity: {
      type: Number,
      min: [1, 'Capacity must be at least 1'],
      default: 1,
    },
    availability: {
      type: Boolean,
      default: true,
    },
    department: {
      type: String,
      trim: true,
      default: 'Campus Operations',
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

resourceSchema.index({ type: 1, availability: 1 })
resourceSchema.index({ name: 1 })

module.exports = mongoose.model('Resource', resourceSchema)
module.exports.RESOURCE_TYPES = RESOURCE_TYPES
