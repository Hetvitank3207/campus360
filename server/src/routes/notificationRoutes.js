const express = require('express')
const {
  listNotifications,
  markAllAsRead,
  markAsRead,
} = require('../controllers/notificationController')
const { protect } = require('../middleware/auth')

const router = express.Router()

router.use(protect)

router.get('/', listNotifications)
router.put('/read-all', markAllAsRead)
router.put('/:id/read', markAsRead)

module.exports = router
