import mongoose from 'mongoose';
import crypto from 'crypto';

const conversationSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    user1Id: { type: String, required: true, ref: 'User' },
    user2Id: { type: String, required: true, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

conversationSchema.virtual('id').get(function () {
  return this._id;
});

conversationSchema.index({ user1Id: 1, user2Id: 1 }, { unique: true });
conversationSchema.index({ user1Id: 1 });
conversationSchema.index({ user2Id: 1 });

const Conversation = mongoose.models.Conversation || mongoose.model('Conversation', conversationSchema);
export default Conversation;
