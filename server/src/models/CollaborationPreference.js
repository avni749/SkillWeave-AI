import mongoose from 'mongoose';
import crypto from 'crypto';

const collaborationPreferenceSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    userId: { type: String, required: true, unique: true, ref: 'User' },
    lookingForSkills: { type: [String], default: [] },
    preferredTechs: { type: [String], default: [] },
    projectInterests: { type: [String], default: [] },
    collaborationGoals: { type: [String], default: [] },
    preferredTeamRoles: { type: [String], default: [] },
    preferredTopics: { type: [String], default: [] },
    preferredDomains: { type: [String], default: [] },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

collaborationPreferenceSchema.virtual('id').get(function () {
  return this._id;
});


const CollaborationPreference = mongoose.models.CollaborationPreference || mongoose.model('CollaborationPreference', collaborationPreferenceSchema);
export default CollaborationPreference;
