import mongoose from 'mongoose';
import crypto from 'crypto';

const followSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    followerId: { type: String, required: true, ref: 'User' },
    followingId: { type: String, required: true, ref: 'User' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

followSchema.virtual('id').get(function () {
  return this._id;
});

followSchema.index({ followerId: 1, followingId: 1 }, { unique: true });
followSchema.index({ followerId: 1 });
followSchema.index({ followingId: 1 });

const Follow = mongoose.models.Follow || mongoose.model('Follow', followSchema);
export default Follow;
