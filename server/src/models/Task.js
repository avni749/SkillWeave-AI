import mongoose from 'mongoose';
import crypto from 'crypto';

const taskSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    workspaceId: { type: String, default: null, ref: 'CollaborationRequest' },
    roomId: { type: String, default: null, ref: 'CollaborationRoom' },
    title: { type: String, required: true },
    description: { type: String, default: null },
    status: { type: String, default: 'TODO', enum: ['TODO', 'IN_PROGRESS', 'COMPLETED'] },
    assigneeId: { type: String, default: null, ref: 'User' },
    creatorId: { type: String, required: true, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

taskSchema.virtual('id').get(function () {
  return this._id;
});

taskSchema.index({ workspaceId: 1 });
taskSchema.index({ roomId: 1 });
taskSchema.index({ assigneeId: 1 });

const Task = mongoose.models.Task || mongoose.model('Task', taskSchema);
export default Task;
