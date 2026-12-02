const activityService = require('../services/activityService');
const { asyncHandler } = require('../utils/errors');

const list = asyncHandler(async (req, res) => {
  const result = await activityService.listActivity({
    userId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json(result);
});

module.exports = { list };
