import mongoose from 'mongoose';
import crypto from 'crypto';

export const buildCollaborationPairKey = (userA, userB) => {
  return [String(userA), String(userB)].sort().join(':');
};

const collaborationRequestSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    senderId: { type: String, required: true, ref: 'User' },
    receiverId: { type: String, required: true, ref: 'User' },
    pairKey: { type: String, required: true },
    status: { type: String, default: 'PENDING', enum: ['PENDING', 'ACCEPTED', 'REJECTED'] },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

collaborationRequestSchema.pre('validate', function () {
  if (!this.pairKey && this.senderId && this.receiverId) {
    this.pairKey = buildCollaborationPairKey(this.senderId, this.receiverId);
  }
});

collaborationRequestSchema.virtual('id').get(function () {
  return this._id;
});

collaborationRequestSchema.index({ senderId: 1, receiverId: 1 }, { unique: true });
collaborationRequestSchema.index(
  { pairKey: 1 },
  { unique: true, partialFilterExpression: { pairKey: { $type: 'string' } } }
);
collaborationRequestSchema.index({ senderId: 1 });
collaborationRequestSchema.index({ receiverId: 1 });

const CollaborationRequest = mongoose.models.CollaborationRequest || mongoose.model('CollaborationRequest', collaborationRequestSchema);
export default CollaborationRequest;
