const express = require('express')
const {
  clearCache,
  getAdminDashboard,
  getCacheStats,
  getDashboardStats,
  getFacultyDashboard,
  getStudentDashboard,
} = require('../controllers/dashboardController')
const { authorize, protect } = require('../middleware/auth')

const router = express.Router()

router.use(protect)

router.get('/stats', getDashboardStats)
router.get('/student', authorize('student', 'faculty', 'admin'), getStudentDashboard)
router.get('/faculty', authorize('faculty', 'admin'), getFacultyDashboard)
router.get('/admin', authorize('admin'), getAdminDashboard)
router.get('/cache-stats', authorize('admin'), getCacheStats)
router.post('/cache-clear', authorize('admin'), clearCache)

module.exports = router
