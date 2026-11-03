import mongoose from 'mongoose';

const favouriteReportSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reportName: { type: String, required: true },
  reportUrl: { type: String, required: true }, // Route path of the report
});

export default mongoose.models.FavouriteReport || mongoose.model('FavouriteReport', favouriteReportSchema);