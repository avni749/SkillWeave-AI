import Follow from '../models/Follow.js';
import Post from '../models/Post.js';
import Like from '../models/Like.js';
import Comment from '../models/Comment.js';
import { formatDoc, loadUsersWithProfilesMap } from '../utils/dbHelpers.js';

export const getFeed = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;
    const userId = req.user.id;

    const following = await Follow.find({ followerId: userId }).select('followingId').lean();
    const followingIds = following.map((f) => f.followingId);
    followingIds.push(userId);

    const filter = { authorId: { $in: followingIds } };

    const [postDocs, total] = await Promise.all([
      Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      Post.countDocuments(filter),
    ]);

    const postIds = postDocs.map((p) => String(p._id));
    const authorIds = postDocs.map((p) => p.authorId);

    const [authorMap, likeCounts, commentCounts, userLikes] = await Promise.all([
      loadUsersWithProfilesMap(authorIds, {
        userFields: 'name',
        profileFields: 'userId profilePicture targetRole',
      }),
      postIds.length > 0
        ? Like.aggregate([
            { $match: { postId: { $in: postIds } } },
            { $group: { _id: '$postId', count: { $sum: 1 } } },
          ])
        : Promise.resolve([]),
      postIds.length > 0
        ? Comment.aggregate([
            { $match: { postId: { $in: postIds } } },
            { $group: { _id: '$postId', count: { $sum: 1 } } },
          ])
        : Promise.resolve([]),
      postIds.length > 0
        ? Like.find({ postId: { $in: postIds }, authorId: userId }).select('postId').lean()
        : Promise.resolve([]),
    ]);

    const likeMap = new Map(likeCounts.map((item) => [String(item._id), item.count]));
    const commentMap = new Map(commentCounts.map((item) => [String(item._id), item.count]));
    const likedPostIds = new Set(userLikes.map((item) => String(item.postId)));

    const posts = postDocs.map((doc) => {
      const post = formatDoc(doc);
      post.author = authorMap.get(post.authorId) || null;
      post._count = {
        likes: likeMap.get(post.id) || 0,
        comments: commentMap.get(post.id) || 0,
      };
      post.isLiked = likedPostIds.has(post.id);
      return post;
    });

    res.status(200).json({
      success: true,
      posts,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    console.error('Feed Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
