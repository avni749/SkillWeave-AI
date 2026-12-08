import mongoose from 'mongoose';
import crypto from 'crypto';

const sanitizeTransform = (_doc, ret) => {
  ret.id = String(ret._id);
  delete ret.__v;
  delete ret.password;
  return ret;
};

const userSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, transform: sanitizeTransform },
    toObject: { virtuals: true, transform: sanitizeTransform },
  }
);

userSchema.virtual('id').get(function () {
  return this._id;
});

userSchema.index({ name: 1 });

const User = mongoose.models.User || mongoose.model('User', userSchema);
export default User;
