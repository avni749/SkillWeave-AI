import mongoose from 'mongoose';
import crypto from 'crypto';

const collaborationRoomMemberSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    roomId: { type: String, required: true, ref: 'CollaborationRoom' },
    userId: { type: String, required: true, ref: 'User' },
    joinedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

collaborationRoomMemberSchema.virtual('id').get(function () {
  return this._id;
});

collaborationRoomMemberSchema.index({ roomId: 1, userId: 1 }, { unique: true });
collaborationRoomMemberSchema.index({ userId: 1 });

const CollaborationRoomMember = mongoose.models.CollaborationRoomMember || mongoose.model('CollaborationRoomMember', collaborationRoomMemberSchema);
export default CollaborationRoomMember;
