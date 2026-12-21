import mongoose from 'mongoose';
import crypto from 'crypto';

const postSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    content: { type: String, required: true },
    imageUrl: { type: String, default: null },
    authorId: { type: String, required: true, ref: 'User' },
    postType: { type: String, enum: ['general', 'project'], default: 'general' },
    projectTitle: { type: String, default: null },
    projectStatus: { type: String, enum: ['open', 'completed'], default: 'open' },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

postSchema.virtual('id').get(function () {
  return this._id;
});

postSchema.index({ authorId: 1 });
postSchema.index({ createdAt: -1 });

const Post = mongoose.models.Post || mongoose.model('Post', postSchema);
export default Post;
