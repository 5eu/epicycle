import mongoose from 'mongoose';

const drawingSchema = new mongoose.Schema({
  name: { type: String, default: 'Untitled' },
  shortId: { type: String, unique: true, index: true },
  points: [{ x: Number, y: Number }],
  circleCount: { type: Number, default: 50 },
  views: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.model('Drawing', drawingSchema);
