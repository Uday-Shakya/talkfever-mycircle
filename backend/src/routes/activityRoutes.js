const express = require('express');
const activityController = require('../controllers/activityController');
const { requireAuth } = require('../middlewares/auth');

const router = express.Router();

router.use(requireAuth);
router.get('/', activityController.list);

module.exports = router;
