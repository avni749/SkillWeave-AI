import User from '../models/User.js';
import Follow from '../models/Follow.js';
import { loadUsersWithProfilesMap } from '../utils/dbHelpers.js';

export const followUser = async (req, res) => {
  try {
    const { id: followingId } = req.params;
    const followerId = req.user.id;

    if (followerId === followingId) {
      return res.status(400).json({ success: false, message: 'You cannot follow yourself' });
    }

    const userToFollow = await User.findById(followingId).select('_id').lean();
    if (!userToFollow) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const existingFollow = await Follow.findOne({ followerId, followingId }).select('_id').lean();
    if (existingFollow) {
      return res.status(400).json({ success: false, message: 'You are already following this user' });
    }

    await Follow.create({ followerId, followingId });

    res.status(200).json({ success: true, message: 'User followed successfully' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'You are already following this user' });
    }
    console.error('Follow Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const unfollowUser = async (req, res) => {
  try {
    const { id: followingId } = req.params;
    const followerId = req.user.id;

    const deleted = await Follow.findOneAndDelete({ followerId, followingId }).lean();
    if (!deleted) {
      return res.status(400).json({ success: false, message: 'You are not following this user' });
    }

    res.status(200).json({ success: true, message: 'User unfollowed successfully' });
  } catch (error) {
    console.error('Unfollow Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getFollowers = async (req, res) => {
  try {
    const { id: userId } = req.params;
    const followDocs = await Follow.find({ followingId: userId }).select('followerId').lean();
    const followerIds = followDocs.map((f) => f.followerId);
    const usersMap = await loadUsersWithProfilesMap(followerIds, {
      userFields: 'name',
      profileFields: 'userId profilePicture bio',
    });

    const followers = followerIds.map((id) => usersMap.get(id)).filter(Boolean);
    res.status(200).json({ success: true, followers });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getFollowing = async (req, res) => {
  try {
    const { id: userId } = req.params;
    const followDocs = await Follow.find({ followerId: userId }).select('followingId').lean();
    const followingIds = followDocs.map((f) => f.followingId);
    const usersMap = await loadUsersWithProfilesMap(followingIds, {
      userFields: 'name',
      profileFields: 'userId profilePicture bio',
    });

    const following = followingIds.map((id) => usersMap.get(id)).filter(Boolean);
    res.status(200).json({ success: true, following });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
