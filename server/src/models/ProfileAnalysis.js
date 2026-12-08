import mongoose from 'mongoose';
import crypto from 'crypto';

const profileAnalysisSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    userId: { type: String, required: true, ref: 'User' },
    targetRole: { type: String, required: true },
    inputSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    analysisResult: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

profileAnalysisSchema.virtual('id').get(function () {
  return this._id;
});

profileAnalysisSchema.index({ userId: 1 });

const ProfileAnalysis = mongoose.models.ProfileAnalysis || mongoose.model('ProfileAnalysis', profileAnalysisSchema);
export default ProfileAnalysis;
