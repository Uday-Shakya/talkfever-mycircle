const express = require('express');
const circleController = require('../controllers/circleController');
const { requireAuth } = require('../middlewares/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/overview', circleController.overview);
router.get('/following', circleController.listFollowing);
router.get('/followers', circleController.listFollowers);
router.get('/requests/sent', circleController.listSentRequests);
router.get('/requests/received', circleController.listReceivedRequests);

module.exports = router;
