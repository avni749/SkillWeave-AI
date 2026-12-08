import mongoose from 'mongoose';
import crypto from 'crypto';

const userTopicSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    userId: { type: String, required: true, ref: 'User' },
    topicId: { type: String, required: true, ref: 'Topic' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

userTopicSchema.virtual('id').get(function () {
  return this._id;
});

userTopicSchema.index({ userId: 1, topicId: 1 }, { unique: true });

const UserTopic = mongoose.models.UserTopic || mongoose.model('UserTopic', userTopicSchema);
export default UserTopic;
