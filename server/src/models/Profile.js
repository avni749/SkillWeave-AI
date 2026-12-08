import mongoose from 'mongoose';
import crypto from 'crypto';

const profileSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    userId: { type: String, required: true, unique: true, ref: 'User' },
    bio: { type: String, default: null },
    profilePicture: { type: String, default: null },
    location: { type: String, default: null },
    education: { type: String, default: null },
    experience: { type: String, default: null },
    targetRole: { type: String, default: null },
    githubUsername: { type: String, default: null },
    linkedinUrl: { type: String, default: null },
    portfolioUrl: { type: String, default: null },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

profileSchema.virtual('id').get(function () {
  return this._id;
});

profileSchema.index({ targetRole: 1 });

const Profile = mongoose.models.Profile || mongoose.model('Profile', profileSchema);
export default Profile;
