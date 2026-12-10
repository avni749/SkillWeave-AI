import jwt from 'jsonwebtoken';
import User from '../models/User.js';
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

      req.user = formatDoc(user);
      next();
    } catch {
      return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }
  } else {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }
};

export const optionalProtect = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.id)
        .select('name email createdAt updatedAt')
        .lean();

      if (user) {
        const formattedUser = formatDoc(user);
        req.user = formattedUser;
      }
    } catch {
      // Optional auth: ignore invalid/expired tokens and treat request as anonymous
    }
  }
  next();
};
