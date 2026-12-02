const authService = require('../services/authService');
const { asyncHandler } = require('../utils/errors');

const register = asyncHandler(async (req, res) => {
  const { name, email, password, bio, avatarUrl, privacySetting } = req.body || {};
  const data = await authService.register({
    name,
    email,
    password,
    bio,
    avatarUrl,
    privacySetting,
  });
  res.status(201).json(data);
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const data = await authService.login({ email, password });
  res.status(200).json(data);
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  res.status(200).json({ user });
});

module.exports = { register, login, me };
