import mongoose from 'mongoose';
import crypto from 'crypto';

const collaborationRequestSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    senderId: { type: String, required: true, ref: 'User' },
    receiverId: { type: String, required: true, ref: 'User' },
    status: { type: String, default: 'PENDING', enum: ['PENDING', 'ACCEPTED', 'REJECTED'] },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

collaborationRequestSchema.virtual('id').get(function () {
  return this._id;
});

collaborationRequestSchema.index({ senderId: 1, receiverId: 1 }, { unique: true });
collaborationRequestSchema.index({ senderId: 1 });
collaborationRequestSchema.index({ receiverId: 1 });

const CollaborationRequest = mongoose.models.CollaborationRequest || mongoose.model('CollaborationRequest', collaborationRequestSchema);
export default CollaborationRequest;
