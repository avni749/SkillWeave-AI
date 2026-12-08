import mongoose from 'mongoose';
import crypto from 'crypto';

const collaborationRoomSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true },
    description: { type: String, default: null },
    creatorId: { type: String, required: true, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

collaborationRoomSchema.virtual('id').get(function () {
  return this._id;
});

const CollaborationRoom = mongoose.models.CollaborationRoom || mongoose.model('CollaborationRoom', collaborationRoomSchema);
export default CollaborationRoom;
