import mongoose from 'mongoose';
import crypto from 'crypto';

const skillSchema = new mongoose.Schema(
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

skillSchema.virtual('id').get(function () {
  return this._id;
});


const Skill = mongoose.models.Skill || mongoose.model('Skill', skillSchema);
export default Skill;
