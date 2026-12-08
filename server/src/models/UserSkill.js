import mongoose from 'mongoose';
import crypto from 'crypto';

const userSkillSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    userId: { type: String, required: true, ref: 'User' },
    skillId: { type: String, required: true, ref: 'Skill' },
    level: { type: String, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

userSkillSchema.virtual('id').get(function () {
  return this._id;
});

userSkillSchema.index({ userId: 1, skillId: 1 }, { unique: true });
userSkillSchema.index({ userId: 1 });
userSkillSchema.index({ skillId: 1 });

const UserSkill = mongoose.models.UserSkill || mongoose.model('UserSkill', userSkillSchema);
export default UserSkill;
