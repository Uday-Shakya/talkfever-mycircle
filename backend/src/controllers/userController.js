const userService = require('../services/userService');
const { asyncHandler } = require('../utils/errors');

const search = asyncHandler(async (req, res) => {
  const { q, page, limit } = req.query;
  const result = await userService.searchUsers({
    currentUserId: req.user.id,
    q,
    page,
    limit,
  });
  res.status(200).json(result);
});

const updateMe = asyncHandler(async (req, res) => {
  const result = await userService.updateProfile(req.user.id, req.body || {});
  res.status(200).json(result);
});

module.exports = { search, updateMe };
