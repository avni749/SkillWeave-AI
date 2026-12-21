import mongoose from 'mongoose';
import crypto from 'crypto';

const collaborationRoomSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true },
    description: { type: String, default: null },
    creatorId: { type: String, required: true, ref: 'User' },
    projectId: { type: String, default: null, ref: 'Post' },
    type: { type: String, enum: ['workspace', 'project'], default: 'workspace' },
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

collaborationRoomSchema.index(
  { projectId: 1 },
  { unique: true, partialFilterExpression: { projectId: { $type: 'string' } } }
);

const CollaborationRoom = mongoose.models.CollaborationRoom || mongoose.model('CollaborationRoom', collaborationRoomSchema);
export default CollaborationRoom;
