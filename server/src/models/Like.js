import mongoose from 'mongoose';
import crypto from 'crypto';

const likeSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    postId: { type: String, required: true, ref: 'Post' },
    authorId: { type: String, required: true, ref: 'User' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

likeSchema.virtual('id').get(function () {
  return this._id;
});

likeSchema.index({ postId: 1, authorId: 1 }, { unique: true });
likeSchema.index({ postId: 1 });
likeSchema.index({ authorId: 1 });

const Like = mongoose.models.Like || mongoose.model('Like', likeSchema);
export default Like;
