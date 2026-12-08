import mongoose from 'mongoose';
import crypto from 'crypto';

const topicSchema = new mongoose.Schema(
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

topicSchema.virtual('id').get(function () {
  return this._id;
});


const Topic = mongoose.models.Topic || mongoose.model('Topic', topicSchema);
export default Topic;
