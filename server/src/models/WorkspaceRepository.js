import mongoose from 'mongoose';
import crypto from 'crypto';

const workspaceRepositorySchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    workspaceId: { type: String, required: true, unique: true, ref: 'CollaborationRequest' },
    owner: { type: String, required: true },
    repoName: { type: String, required: true },
    repoUrl: { type: String, required: true },
    addedById: { type: String, required: true, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

workspaceRepositorySchema.virtual('id').get(function () {
  return this._id;
});


const WorkspaceRepository = mongoose.models.WorkspaceRepository || mongoose.model('WorkspaceRepository', workspaceRepositorySchema);
export default WorkspaceRepository;
