import mongoose from 'mongoose';
import crypto from 'crypto';

const userDomainSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    userId: { type: String, required: true, ref: 'User' },
    domainId: { type: String, required: true, ref: 'Domain' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

userDomainSchema.virtual('id').get(function () {
  return this._id;
});

userDomainSchema.index({ userId: 1, domainId: 1 }, { unique: true });

const UserDomain = mongoose.models.UserDomain || mongoose.model('UserDomain', userDomainSchema);
export default UserDomain;
