import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, targetRole, preferredDifficulty } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    targetRole,
    preferredDifficulty,
  });

  const token = signToken(user._id.toString());

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account registered successfully.',
    data: {
      token,
      user: user.toSafeJSON(),
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signToken(user._id.toString());

  return sendSuccess(res, {
    message: 'Logged in successfully.',
    data: {
      token,
      user: user.toSafeJSON(),
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Profile retrieved.',
    data: { user: req.user.toSafeJSON() },
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, role, targetRole, preferredDifficulty } = req.body;
  if (name !== undefined) req.user.name = name;
  if (role !== undefined) req.user.role = role;
  if (targetRole !== undefined) req.user.targetRole = targetRole;
  if (preferredDifficulty !== undefined) req.user.preferredDifficulty = preferredDifficulty;

  await req.user.save();

  return sendSuccess(res, {
    message: 'Profile updated successfully.',
    data: { user: req.user.toSafeJSON() },
  });
});
