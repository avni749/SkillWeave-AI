import mongoose from 'mongoose';
import crypto from 'crypto';

const issueCommentSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    issueId: { type: String, required: true, ref: 'Issue' },
    userId: { type: String, required: true, ref: 'User' },
    content: { type: String, required: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

issueCommentSchema.virtual('id').get(function () {
  return this._id;
});

issueCommentSchema.index({ issueId: 1 });

const IssueComment = mongoose.models.IssueComment || mongoose.model('IssueComment', issueCommentSchema);
export default IssueComment;
