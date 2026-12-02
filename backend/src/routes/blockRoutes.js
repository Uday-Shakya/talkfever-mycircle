const express = require('express');
const blockController = require('../controllers/blockController');
const { requireAuth } = require('../middlewares/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', blockController.list);
router.post('/', blockController.block);
router.delete('/:targetUserId', blockController.unblock);

module.exports = router;
