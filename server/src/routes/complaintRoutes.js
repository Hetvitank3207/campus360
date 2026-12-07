const express = require('express')
const {
  createComplaint,
  deleteComplaint,
  getComplaint,
  listComplaints,
  updateComplaint,
} = require('../controllers/complaintController')
const { protect } = require('../middleware/auth')

const router = express.Router()

router.use(protect)

router.route('/').get(listComplaints).post(createComplaint)
router
  .route('/:id')
  .get(getComplaint)
  .put(updateComplaint)
  .delete(deleteComplaint)

module.exports = router
