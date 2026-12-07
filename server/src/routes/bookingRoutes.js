const express = require('express')
const {
  createBooking,
  listBookings,
  updateBookingStatus,
} = require('../controllers/bookingController')
const { authorize, protect } = require('../middleware/auth')

const router = express.Router()

router.use(protect)

router.route('/').get(listBookings).post(createBooking)
router.put('/:id/status', authorize('faculty', 'admin'), updateBookingStatus)

module.exports = router
