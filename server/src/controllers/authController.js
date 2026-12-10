import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import RefreshToken from '../models/RefreshToken.js';
import { generateAccessToken, generateRefreshToken } from '../utils/generateToken.js';
import { registerSchema, loginSchema } from '../validators/authValidator.js';
import { formatDoc, getZodErrorMessage, loadUserSkillsMap } from '../utils/dbHelpers.js';

const setRefreshTokenCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

export const registerUser = async (req, res) => {
  try {
    const validatedData = registerSchema.parse(req.body);
    const { name, email, password } = validatedData;
    const normalizedEmail = email.toLowerCase().trim();

    const userExists = await User.findOne({ email: normalizedEmail }).select('_id').lean();
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
    });
  } catch (error) {
    console.error('Registration Error:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: getZodErrorMessage(error) });
    }
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const loginUser = async (req, res) => {
  try {
    const validatedData = loginSchema.parse(req.body);
    const { email, password } = validatedData;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password').lean();
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const userId = String(user._id);
    const profile = await Profile.findOne({ userId }).select('profilePicture').lean();

    const accessToken = generateAccessToken(userId);
    const refreshToken = generateRefreshToken(userId);

    const decodedRefresh = jwt.decode(refreshToken);
    await RefreshToken.create({
      token: refreshToken,
      userId,
      expiresAt: new Date(decodedRefresh.exp * 1000),
    });

    setRefreshTokenCookie(res, refreshToken);

    res.status(200).json({
      success: true,
      accessToken,
      user: {
        id: userId,
        name: user.name,
        email: user.email,
        profile: profile ? { profilePicture: profile.profilePicture ?? null } : null,
      },
    });
  } catch (error) {
    console.error('Login Error:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: getZodErrorMessage(error) });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const refreshTokenHandler = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    return res.status(401).json({ success: false, message: 'Not authorized, no refresh token' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    const storedToken = await RefreshToken.findOne({ token: refreshToken });

    if (!storedToken) {
      return res.status(401).json({ success: false, message: 'Token is invalid or revoked' });
    }

    if (storedToken.revoked) {
      // Reuse detection: revoke all active refresh tokens for this user
      await RefreshToken.updateMany(
        { userId: storedToken.userId, revoked: false },
        { $set: { revoked: true } }
      );
      return res.status(401).json({ success: false, message: 'Token is invalid or revoked' });
    }

    if (storedToken.expiresAt < new Date()) {
      return res.status(401).json({ success: false, message: 'Token is invalid or revoked' });
    }

    const userExists = await User.exists({ _id: decoded.id });
    if (!userExists) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }

    const accessToken = generateAccessToken(decoded.id);
    const newRefreshToken = generateRefreshToken(decoded.id);

    // Rotate refresh token
    await RefreshToken.findByIdAndUpdate(storedToken._id, { $set: { revoked: true } });

    const decodedNewRefresh = jwt.decode(newRefreshToken);
    await RefreshToken.create({
      token: newRefreshToken,
      userId: decoded.id,
      expiresAt: new Date(decodedNewRefresh.exp * 1000),
    });

    setRefreshTokenCookie(res, newRefreshToken);

    res.status(200).json({
      success: true,
      accessToken,
    });
  } catch {
    res.status(401).json({ success: false, message: 'Not authorized, token failed' });
  }
};

export const logoutUser = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (refreshToken) {
    try {
      await RefreshToken.updateMany(
        { token: refreshToken },
        { $set: { revoked: true } }
      );
    } catch (error) {
      console.error('Error revoking token on logout:', error);
    }
  }

  res.cookie('refreshToken', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    expires: new Date(0),
  });

  res.status(200).json({ success: true, message: 'Logged out successfully' });
};

export const getMe = async (req, res) => {
  try {
    const userId = req.user.id;
    const [profileDoc, userSkillsMap] = await Promise.all([
      Profile.findOne({ userId })
        .select('profilePicture bio location education experience targetRole githubUsername linkedinUrl portfolioUrl')
        .lean(),
      loadUserSkillsMap([userId]),
    ]);

    res.status(200).json({
      success: true,
      user: {
        ...req.user,
        profile: profileDoc ? formatDoc(profileDoc) : null,
        userSkills: userSkillsMap.get(userId) || [],
      },
    });
  } catch {
    res.status(200).json({
      success: true,
      user: req.user,
    });
  }
};
