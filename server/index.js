import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { nanoid } from 'nanoid';
import Drawing from './models/Drawing.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Connect to MongoDB
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/epicycle';
mongoose.connect(MONGO_URI)
  .then(() => console.log('📐 MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// --- API Routes ---

// Save drawing
app.post('/api/drawings', async (req, res) => {
  try {
    const { points, circleCount, name } = req.body;
    if (!points || points.length < 10) {
      return res.status(400).json({ error: 'Need at least 10 points' });
    }

    const drawing = await Drawing.create({
      name: name || 'Untitled',
      shortId: nanoid(8),
      points: points.slice(0, 512), // Limit points
      circleCount: circleCount || 50,
    });

    res.json({ id: drawing._id, shortId: drawing.shortId });
  } catch (err) {
    console.error('Save error:', err);
    res.status(500).json({ error: 'Save failed' });
  }
});

// Get gallery (latest 50)
app.get('/api/drawings', async (req, res) => {
  try {
    const drawings = await Drawing.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .select('-__v');
    res.json(drawings);
  } catch (err) {
    res.status(500).json({ error: 'Fetch failed' });
  }
});

// Get drawing by shortId
app.get('/api/drawings/:id', async (req, res) => {
  try {
    const drawing = await Drawing.findOne({ shortId: req.params.id });
    if (!drawing) {
      return res.status(404).json({ error: 'Not found' });
    }
    drawing.views += 1;
    await drawing.save();
    res.json(drawing);
  } catch (err) {
    res.status(500).json({ error: 'Fetch failed' });
  }
});

// Delete drawing
app.delete('/api/drawings/:id', async (req, res) => {
  try {
    await Drawing.findOneAndDelete({ shortId: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Delete failed' });
  }
});

// Stats
app.get('/api/stats', async (req, res) => {
  try {
    const total = await Drawing.countDocuments();
    const totalViews = await Drawing.aggregate([
      { $group: { _id: null, views: { $sum: '$views' } } }
    ]);
    res.json({
      totalDrawings: total,
      totalViews: totalViews[0]?.views || 0,
    });
  } catch (err) {
    res.status(500).json({ error: 'Stats failed' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`📐 Epicycle API on port ${PORT}`);
});
