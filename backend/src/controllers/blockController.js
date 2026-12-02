const blockService = require('../services/blockService');
const { asyncHandler } = require('../utils/errors');

const block = asyncHandler(async (req, res) => {
  const { targetUserId } = req.body || {};
  const result = await blockService.blockUser({
    actorId: req.user.id,
    targetUserId,
  });
  res.status(201).json(result);
});

const unblock = asyncHandler(async (req, res) => {
  const result = await blockService.unblockUser({
    actorId: req.user.id,
    targetUserId: req.params.targetUserId,
  });
  res.status(200).json(result);
});

const list = asyncHandler(async (req, res) => {
  const items = await blockService.listBlockedUsers(req.user.id);
  res.status(200).json({ items });
});

module.exports = { block, unblock, list };
