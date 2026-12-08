import mongoose from 'mongoose';
import crypto from 'crypto';

const messageSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    conversationId: { type: String, required: true, ref: 'Conversation' },
    senderId: { type: String, required: true, ref: 'User' },
    content: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

messageSchema.virtual('id').get(function () {
  return this._id;
});

messageSchema.index({ conversationId: 1 });
messageSchema.index({ createdAt: -1 });

const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);
export default Message;
