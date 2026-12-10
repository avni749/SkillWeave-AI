import Post from '../models/Post.js';
import Like from '../models/Like.js';
import Comment from '../models/Comment.js';
import { postSchema, commentSchema } from '../validators/socialValidator.js';
import { formatDoc, getZodErrorMessage, loadUsersWithProfilesMap } from '../utils/dbHelpers.js';

export const createPost = async (req, res) => {
  try {
    const { content, imageUrl } = postSchema.parse(req.body);
    const post = await Post.create({
      content,
      imageUrl: imageUrl || null,
      authorId: req.user.id,
    });
    res.status(201).json({ success: true, post: formatDoc(post) });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: getZodErrorMessage(error) });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getPosts = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [postDocs, total] = await Promise.all([
      Post.find().sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      Post.countDocuments(),
    ]);

    const postIds = postDocs.map((p) => String(p._id));
    const authorIds = postDocs.map((p) => p.authorId);

    const [authorMap, likeCounts, commentCounts, userLikes] = await Promise.all([
      loadUsersWithProfilesMap(authorIds, {
        userFields: 'name',
        profileFields: 'userId profilePicture',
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
      req.user && postIds.length > 0
        ? Like.find({ postId: { $in: postIds }, authorId: req.user.id }).select('postId').lean()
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
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getPostById = async (req, res) => {
  try {
    const postDoc = await Post.findById(req.params.id).lean();
    if (!postDoc) return res.status(404).json({ success: false, message: 'Post not found' });

    const post = formatDoc(postDoc);
    const [authorMap, likesCount, commentsCount, userLike] = await Promise.all([
      loadUsersWithProfilesMap([post.authorId], {
        userFields: 'name',
        profileFields: 'userId profilePicture',
      }),
      Like.countDocuments({ postId: post.id }),
      Comment.countDocuments({ postId: post.id }),
      req.user
        ? Like.findOne({ postId: post.id, authorId: req.user.id }).select('_id').lean()
        : Promise.resolve(null),
    ]);

    post.author = authorMap.get(post.authorId) || null;
    post._count = { likes: likesCount, comments: commentsCount };

    res.status(200).json({ success: true, post, isLiked: Boolean(userLike) });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const updatePost = async (req, res) => {
  try {
    const { content, imageUrl } = postSchema.parse(req.body);
    const post = await Post.findById(req.params.id).lean();

    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
    if (post.authorId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    const updatedPost = await Post.findByIdAndUpdate(
      req.params.id,
      { $set: { content, imageUrl: imageUrl || null } },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    res.status(200).json({ success: true, post: formatDoc(updatedPost) });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: getZodErrorMessage(error) });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).lean();

    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
    if (post.authorId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    await Promise.all([
      Comment.deleteMany({ postId: req.params.id }),
      Like.deleteMany({ postId: req.params.id }),
      Post.deleteOne({ _id: req.params.id }),
    ]);

    res.status(200).json({ success: true, message: 'Post deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// --- LIKES ---

export const likePost = async (req, res) => {
  try {
    const { id: postId } = req.params;

    const post = await Post.findById(postId).select('_id').lean();
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    const existingLike = await Like.findOne({ postId, authorId: req.user.id }).select('_id').lean();
    if (existingLike) {
      return res.status(400).json({ success: false, message: 'Already liked' });
    }

    await Like.create({ postId, authorId: req.user.id });

    const likeCount = await Like.countDocuments({ postId });
    res.status(200).json({ success: true, message: 'Post liked', likeCount });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Already liked' });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const unlikePost = async (req, res) => {
  try {
    const { id: postId } = req.params;
    const deleted = await Like.findOneAndDelete({ postId, authorId: req.user.id }).lean();

    if (!deleted) {
      return res.status(400).json({ success: false, message: 'Has not been liked' });
    }

    const likeCount = await Like.countDocuments({ postId });
    res.status(200).json({ success: true, message: 'Post unliked', likeCount });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// --- COMMENTS ---

export const createComment = async (req, res) => {
  try {
    const { content, parentCommentId } = commentSchema.parse(req.body);
    const { id: postId } = req.params;

    const post = await Post.findById(postId).select('_id').lean();
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    if (parentCommentId) {
      const parent = await Comment.findById(parentCommentId).select('postId').lean();
      if (!parent || parent.postId !== postId) {
        return res.status(400).json({ success: false, message: 'Invalid parent comment' });
      }
    }

    const comment = await Comment.create({
      content,
      postId,
      authorId: req.user.id,
      parentCommentId: parentCommentId || null,
    });
    res.status(201).json({ success: true, comment: formatDoc(comment) });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: getZodErrorMessage(error) });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getComments = async (req, res) => {
  try {
    const { id: postId } = req.params;
    const allComments = await Comment.find({ postId }).sort({ createdAt: 1 }).lean();

    const authorIds = allComments.map((c) => c.authorId);
    const authorMap = await loadUsersWithProfilesMap(authorIds, {
      userFields: 'name',
      profileFields: 'userId profilePicture',
    });

    const formatted = allComments.map((doc) => {
      const c = formatDoc(doc);
      c.author = authorMap.get(c.authorId) || null;
      return c;
    });

    const repliesByParent = new Map();
    const topLevel = [];

    for (const c of formatted) {
      if (c.parentCommentId) {
        if (!repliesByParent.has(c.parentCommentId)) {
          repliesByParent.set(c.parentCommentId, []);
        }
        repliesByParent.get(c.parentCommentId).push(c);
      } else {
        topLevel.push(c);
      }
    }

    for (const parent of topLevel) {
      parent.replies = repliesByParent.get(parent.id) || [];
    }

    res.status(200).json({ success: true, comments: topLevel });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const updateComment = async (req, res) => {
  try {
    const { content } = commentSchema.parse(req.body);
    const comment = await Comment.findById(req.params.id).lean();

    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
    if (comment.authorId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    const updatedComment = await Comment.findByIdAndUpdate(
      req.params.id,
      { $set: { content } },
      { returnDocument: 'after', runValidators: true }
    ).lean();
    res.status(200).json({ success: true, comment: formatDoc(updatedComment) });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ success: false, message: getZodErrorMessage(error) });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id).lean();

    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
    if (comment.authorId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    await Promise.all([
      Comment.deleteMany({ parentCommentId: req.params.id }),
      Comment.deleteOne({ _id: req.params.id }),
    ]);

    res.status(200).json({ success: true, message: 'Comment deleted' });
  } catch {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
