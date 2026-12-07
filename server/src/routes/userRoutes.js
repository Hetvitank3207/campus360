const express = require('express')
const {
  listUsers,
  toggleUserStatus,
  updateUserRole,
} = require('../controllers/userController')
const { authorize, protect } = require('../middleware/auth')

const router = express.Router()

router.use(protect, authorize('admin'))

router.get('/', listUsers)
router.put('/:id/status', toggleUserStatus)
router.put('/:id/role', updateUserRole)

module.exports = router
