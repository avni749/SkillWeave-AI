import mongoose from 'mongoose';
import crypto from 'crypto';

const userBadgeSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    userId: { type: String, required: true, ref: 'User' },
    badgeKey: {
      type: String,
      required: true,
      enum: ['first_collaboration', 'team_player', 'top_contributor', 'community_star'],
    },
    title: { type: String, required: true },
    threshold: { type: Number, required: true },
    awardedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

userBadgeSchema.virtual('id').get(function () {
  return this._id;
});

userBadgeSchema.index({ userId: 1, badgeKey: 1 }, { unique: true });

const UserBadge = mongoose.models.UserBadge || mongoose.model('UserBadge', userBadgeSchema);

export default UserBadge;
