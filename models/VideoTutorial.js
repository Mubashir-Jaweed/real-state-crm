import mongoose from 'mongoose';

const videoTutorialSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  videoUrl: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.models.VideoTutorial || mongoose.model('VideoTutorial', videoTutorialSchema);