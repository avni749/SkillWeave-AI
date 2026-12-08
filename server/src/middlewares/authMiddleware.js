import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import { formatDoc } from '../utils/dbHelpers.js';

export const protect = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.id)
        .select('name email createdAt updatedAt')
        .lean();

      if (!user) {
        return res.status(401).json({ success: false, message: 'User not found' });
      }

      const profile = await Profile.findOne({ userId: String(user._id) })
        .select('profilePicture')
        .lean();

      const formattedUser = formatDoc(user);
      formattedUser.profile = profile
        ? { profilePicture: profile.profilePicture ?? null }
        : null;

      req.user = formattedUser;
      next();
    } catch {
      return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }
  } else {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }
};
