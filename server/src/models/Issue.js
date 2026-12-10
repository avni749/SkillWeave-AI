import mongoose from 'mongoose';
import crypto from 'crypto';

const issueSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    workspaceId: { type: String, required: true, ref: 'CollaborationRequest' },
    title: { type: String, required: true },
    description: { type: String, required: true },
    status: { type: String, default: 'OPEN', enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] },
    priority: { type: String, default: 'MEDIUM', enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] },
    creatorId: { type: String, required: true, ref: 'User' },
    assigneeId: { type: String, default: null, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

issueSchema.virtual('id').get(function () {
  return this._id;
});

issueSchema.index({ workspaceId: 1 });

const Issue = mongoose.models.Issue || mongoose.model('Issue', issueSchema);
export default Issue;
