const express = require('express');
const userController = require('../controllers/userController');
const { requireAuth } = require('../middlewares/auth');

const router = express.Router();

router.use(requireAuth);
router.get('/', userController.search);
router.patch('/me', userController.updateMe);

module.exports = router;
