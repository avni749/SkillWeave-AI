import mongoose from 'mongoose';
import crypto from 'crypto';

const projectContributionSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    projectId: { type: String, required: true, ref: 'Post' },
    ownerId: { type: String, required: true, ref: 'User' },
    contributorId: { type: String, required: true, ref: 'User' },
    verified: { type: Boolean, default: false },
    verifiedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

projectContributionSchema.virtual('id').get(function () {
  return this._id;
});

projectContributionSchema.index({ projectId: 1, contributorId: 1 }, { unique: true });
projectContributionSchema.index({ contributorId: 1, verified: 1 });

const ProjectContribution =
  mongoose.models.ProjectContribution ||
  mongoose.model('ProjectContribution', projectContributionSchema);

export default ProjectContribution;
