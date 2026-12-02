const circleService = require('../services/circleService');
const { asyncHandler } = require('../utils/errors');

const addConnection = asyncHandler(async (req, res) => {
  const { targetUserId } = req.body || {};
  const result = await circleService.addConnection({
    actorId: req.user.id,
    targetUserId,
    isCircleBack: false,
  });
  res.status(201).json(result);
});

const circleBack = asyncHandler(async (req, res) => {
  const { targetUserId } = req.body || {};
  const result = await circleService.addConnection({
    actorId: req.user.id,
    targetUserId,
    isCircleBack: true,
  });
  res.status(201).json(result);
});

const acceptRequest = asyncHandler(async (req, res) => {
  const result = await circleService.acceptRequest({
    actorId: req.user.id,
    connectionId: req.params.id,
  });
  res.status(200).json(result);
});

const rejectRequest = asyncHandler(async (req, res) => {
  const result = await circleService.rejectRequest({
    actorId: req.user.id,
    connectionId: req.params.id,
  });
  res.status(200).json(result);
});

const cancelRequest = asyncHandler(async (req, res) => {
  const result = await circleService.cancelRequest({
    actorId: req.user.id,
    connectionId: req.params.id,
  });
  res.status(200).json(result);
});

const removeConnection = asyncHandler(async (req, res) => {
  const result = await circleService.removeConnection({
    actorId: req.user.id,
    connectionId: req.params.id,
  });
  res.status(200).json(result);
});

const overview = asyncHandler(async (req, res) => {
  const result = await circleService.getOverview(req.user.id);
  res.status(200).json(result);
});

const listFollowing = asyncHandler(async (req, res) => {
  const result = await circleService.listFollowing({
    userId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json(result);
});

const listFollowers = asyncHandler(async (req, res) => {
  const result = await circleService.listFollowers({
    userId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json(result);
});

const listSentRequests = asyncHandler(async (req, res) => {
  const result = await circleService.listSentRequests({
    userId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json(result);
});

const listReceivedRequests = asyncHandler(async (req, res) => {
  const result = await circleService.listReceivedRequests({
    userId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json(result);
});

module.exports = {
  addConnection,
  circleBack,
  acceptRequest,
  rejectRequest,
  cancelRequest,
  removeConnection,
  overview,
  listFollowing,
  listFollowers,
  listSentRequests,
  listReceivedRequests,
};
