import mongoose from 'mongoose';
import crypto from 'crypto';

const commentSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    content: { type: String, required: true },
    postId: { type: String, required: true, ref: 'Post' },
    authorId: { type: String, required: true, ref: 'User' },
    parentCommentId: { type: String, default: null, ref: 'Comment' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

commentSchema.virtual('id').get(function () {
  return this._id;
});

commentSchema.index({ postId: 1 });
commentSchema.index({ authorId: 1 });

const Comment = mongoose.models.Comment || mongoose.model('Comment', commentSchema);
export default Comment;
