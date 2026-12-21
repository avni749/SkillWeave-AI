import mongoose from 'mongoose';
import crypto from 'crypto';

const projectCollaborationRequestSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    projectId: { type: String, required: true, ref: 'Post' },
    ownerId: { type: String, required: true, ref: 'User' },
    applicantId: { type: String, required: true, ref: 'User' },
    preferredRole: { type: String, required: true, trim: true, maxlength: 100 },
    intro: { type: String, required: true, trim: true, maxlength: 1000 },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    contribution: { type: String, required: true, trim: true, maxlength: 1000 },
    skillsSnapshot: [{ type: String }],
    selectedRepos: [
      {
        name: { type: String },
        url: { type: String },
        description: { type: String, default: null },
        language: { type: String, default: null },
      },
    ],
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'withdrawn'],
      default: 'pending',
    },
    decidedAt: { type: Date, default: null },
    decidedBy: { type: String, default: null, ref: 'User' },
    rejectReason: { type: String, default: null, maxlength: 500 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

projectCollaborationRequestSchema.virtual('id').get(function () {
  return this._id;
});

projectCollaborationRequestSchema.index(
  { projectId: 1, applicantId: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);
projectCollaborationRequestSchema.index({ ownerId: 1, status: 1 });
projectCollaborationRequestSchema.index({ applicantId: 1, status: 1 });

const ProjectCollaborationRequest =
  mongoose.models.ProjectCollaborationRequest ||
  mongoose.model('ProjectCollaborationRequest', projectCollaborationRequestSchema);

export default ProjectCollaborationRequest;
