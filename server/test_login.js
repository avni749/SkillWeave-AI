import 'dotenv/config';
import { loginSchema } from './src/validators/authValidator.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import connectDB, { disconnectDB } from './src/config/db.js';
import User from './src/models/User.js';
import RefreshToken from './src/models/RefreshToken.js';
import { generateAccessToken, generateRefreshToken } from './src/utils/generateToken.js';

async function testLogin() {
  try {
    await connectDB();
    const data = {
      email: 'avni.test@example.com',
      password: 'TestPass123!',
    };

    const validatedData = loginSchema.parse(data);
    console.log('Validation success:', validatedData.email);

    const user = await User.findOne({ email: data.email.toLowerCase() }).select('+password');
    if (!user) {
      console.log('User not found');
      return;
    }
    console.log('User found:', user.email);

    const isMatch = await bcrypt.compare(data.password, user.password);
    console.log('Password match:', isMatch);

    const userId = String(user._id);
    const accessToken = generateAccessToken(userId);
    const refreshToken = generateRefreshToken(userId);
    console.log('Tokens generated:', Boolean(accessToken && refreshToken));

    const decodedRefresh = jwt.decode(refreshToken);

    await RefreshToken.create({
      token: refreshToken,
      userId,
      expiresAt: new Date(decodedRefresh.exp * 1000),
    });
    console.log('Refresh token stored in DB');
  } catch (e) {
    console.error('Login Error:', e);
  } finally {
    await disconnectDB();
  }
}

testLogin();
