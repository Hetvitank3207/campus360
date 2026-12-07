const express = require('express')
const {
  createResource,
  deleteResource,
  listResources,
  updateResource,
} = require('../controllers/resourceController')
const { authorize, protect } = require('../middleware/auth')

const router = express.Router()

router.use(protect)

router
  .route('/')
  .get(listResources)
  .post(authorize('admin'), createResource)

router
  .route('/:id')
  .put(authorize('admin'), updateResource)
  .delete(authorize('admin'), deleteResource)

module.exports = router
