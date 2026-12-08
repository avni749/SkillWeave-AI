import mongoose from 'mongoose';
import crypto from 'crypto';

const domainSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true, unique: true, trim: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

domainSchema.virtual('id').get(function () {
  return this._id;
});


const Domain = mongoose.models.Domain || mongoose.model('Domain', domainSchema);
export default Domain;
