import mongoose from 'mongoose';
import crypto from 'crypto';

const mindMapNodeSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    workspaceId: { type: String, required: true, ref: 'CollaborationRequest' },
    parentId: { type: String, default: null, ref: 'MindMapNode' },
    title: { type: String, required: true },
    type: { type: String, default: 'NOTE', enum: ['ROOT', 'TASK', 'ISSUE', 'FEATURE', 'NOTE', 'GITHUB'] },
    createdBy: { type: String, required: true, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

mindMapNodeSchema.virtual('id').get(function () {
  return this._id;
});

mindMapNodeSchema.index({ workspaceId: 1 });
mindMapNodeSchema.index({ parentId: 1 });

const MindMapNode = mongoose.models.MindMapNode || mongoose.model('MindMapNode', mindMapNodeSchema);
export default MindMapNode;
