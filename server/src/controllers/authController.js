import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { PCRegistration } from '../models/PCRegistration.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { normalizeUniversityId } from '../utils/constants.js';

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function setAuthCookie(res, token) {
  res.cookie('hu_pcreg_token', token, {
    httpOnly: true,
    sameSite: env.cookieSecure ? 'none' : 'lax',
    secure: env.cookieSecure,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

async function buildSafeUserWithPcFlag(user) {
  const safe = user.toSafeObject();
  const pcCount = await PCRegistration.countDocuments({
    $or: [{ ownerId: user._id }, { universityId: user.universityId }],
  });
  return {
    ...safe,
    pcCount,
    hasRegisteredPc: pcCount > 0,
  };
}

export const register = asyncHandler(async (req, res) => {
  const { fullName, universityId, email, phoneNumber, department, password } = req.validatedBody;
  const normalizedUnivId = normalizeUniversityId(universityId);
  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({
    $or: [{ email: normalizedEmail }, { universityId: normalizedUnivId }],
  });

  if (existingUser) {
    if (existingUser.email === normalizedEmail) {
      throw new AppError('An account with this email address already exists.', 409);
    }
    throw new AppError('An account with this University ID already exists.', 409);
  }

  // Public registration always creates a PC Owner account
  const user = await User.create({
    fullName,
    universityId: normalizedUnivId,
    email: normalizedEmail,
    phoneNumber,
    department,
    password,
    role: 'owner',
    accountStatus: 'active',
  });

  // Link any existing admin-assisted PC registrations matching this University ID
  await PCRegistration.updateMany(
    { universityId: normalizedUnivId, ownerId: null },
    { $set: { ownerId: user._id } }
  );

  const token = signToken(user);
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: await buildSafeUserWithPcFlag(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { identifier, email, password } = req.validatedBody;
  const rawLogin = (identifier || email || '').trim();
  const normalizedEmail = rawLogin.toLowerCase();
  const normalizedUnivId = normalizeUniversityId(rawLogin);

  const user = await User.findOne({
    $or: [{ email: normalizedEmail }, { universityId: normalizedUnivId }],
  }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid credentials. Please verify your email/University ID and password.', 401);
  }

  if (user.accountStatus === 'suspended') {
    throw new AppError('Your account has been suspended. Please contact an administrator.', 403);
  }

  const token = signToken(user);
  setAuthCookie(res, token);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: await buildSafeUserWithPcFlag(user),
  });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie('hu_pcreg_token', {
    httpOnly: true,
    sameSite: env.cookieSecure ? 'none' : 'lax',
    secure: env.cookieSecure,
    path: '/',
  });

  res.json({
    success: true,
    message: 'Signed out successfully.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: await buildSafeUserWithPcFlag(req.user),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, email, phoneNumber, department, currentPassword, newPassword } = req.validatedBody;
  const user = await User.findById(req.user._id).select('+password');

  if (!user) {
    throw new AppError('Account not found.', 404);
  }

  if (email && email.toLowerCase().trim() !== user.email) {
    const emailTaken = await User.findOne({ email: email.toLowerCase().trim(), _id: { $ne: user._id } });
    if (emailTaken) {
      throw new AppError('That email address is already in use by another account.', 409);
    }
    user.email = email.toLowerCase().trim();
  }

  if (phoneNumber !== undefined) user.phoneNumber = phoneNumber;
  if (department !== undefined) user.department = department;
  if (fullName !== undefined && req.user.role === 'admin') {
    user.fullName = fullName;
  }

  if (newPassword) {
    if (!currentPassword) {
      throw new AppError('Please provide your current password to set a new password.', 400);
    }
    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      throw new AppError('Current password is incorrect.', 400);
    }
    user.password = newPassword;
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: await buildSafeUserWithPcFlag(user),
  });
});
