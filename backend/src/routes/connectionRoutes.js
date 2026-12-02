const express = require('express');
const circleController = require('../controllers/circleController');
const { requireAuth } = require('../middlewares/auth');

const router = express.Router();

router.use(requireAuth);

router.post('/', circleController.addConnection);
router.post('/circle-back', circleController.circleBack);
router.post('/:id/accept', circleController.acceptRequest);
router.post('/:id/reject', circleController.rejectRequest);
router.post('/:id/cancel', circleController.cancelRequest);
router.delete('/:id', circleController.removeConnection);

module.exports = router;
