import mongoose from 'mongoose';
import crypto from 'crypto';

const teamMessageSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    roomId: { type: String, required: true, ref: 'CollaborationRoom' },
    senderId: { type: String, required: true, ref: 'User' },
    content: { type: String, required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

teamMessageSchema.virtual('id').get(function () {
  return this._id;
});

teamMessageSchema.index({ roomId: 1 });
teamMessageSchema.index({ createdAt: -1 });

const TeamMessage = mongoose.models.TeamMessage || mongoose.model('TeamMessage', teamMessageSchema);
export default TeamMessage;
