import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store';
import { dft, resamplePath } from '../utils/fourier';

export default function GalleryPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [drawings, setDrawings] = useState([]);
  const [loading, setLoading] = useState(false);

  const { setRawPoints, setCoefficients, setMode, setIsPlaying, clearTrace, setTime } = useStore();

  const fetchGallery = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/drawings');
      if (res.ok) {
        const data = await res.json();
        setDrawings(data);
      }
    } catch (err) {
      console.error('Gallery fetch failed:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) fetchGallery();
  }, [isOpen]);

  const loadDrawing = (drawing) => {
    const points = drawing.points;
    const resampled = resamplePath(points, 256);
    const centerX = resampled.reduce((s, p) => s + p.x, 0) / resampled.length;
    const centerY = resampled.reduce((s, p) => s + p.y, 0) / resampled.length;
    const centered = resampled.map(p => ({ x: p.x - centerX, y: p.y - centerY }));

    // Re-center to current canvas
    const canvas = document.querySelector('canvas');
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const recentered = resampled.map(p => ({
      x: p.x - centerX + cx,
      y: p.y - centerY + cy,
    }));

    const coeffs = dft(centered);
    setRawPoints(recentered);
    setCoefficients(coeffs);
    clearTrace();
    setTime(0);
    setMode('animating');
    setIsPlaying(true);
    setIsOpen(false);
  };

  // Render thumbnail
  const renderThumbnail = (points) => {
    if (!points || points.length < 2) return null;
    const minX = Math.min(...points.map(p => p.x));
    const maxX = Math.max(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y));
    const maxY = Math.max(...points.map(p => p.y));
    const w = maxX - minX || 1;
    const h = maxY - minY || 1;
    const scale = 56 / Math.max(w, h);
    const ox = (64 - w * scale) / 2;
    const oy = (64 - h * scale) / 2;

    const pathD = points.map((p, i) => {
      const x = (p.x - minX) * scale + ox;
      const y = (p.y - minY) * scale + oy;
      return `${i === 0 ? 'M' : 'L'}${x},${y}`;
    }).join(' ') + ' Z';

    return (
      <svg width="64" height="64" viewBox="0 0 64 64">
        <path d={pathD} fill="none" stroke="#00e5ff" strokeWidth="1.5" opacity="0.8" />
      </svg>
    );
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="absolute left-4 bottom-4 bp-btn z-10"
      >
        ☰ Gallery
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: -300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -300 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="absolute left-0 top-0 bottom-0 w-72 bg-blueprint-bg/95 backdrop-blur-md border-r border-blueprint-grid z-20 overflow-hidden"
          >
            <div className="p-4">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <div className="text-[9px] text-blueprint-dim tracking-[0.2em] uppercase">Archive</div>
                  <div className="text-sm font-display text-blueprint-accent glow-text">GALLERY</div>
                </div>
                <button onClick={() => setIsOpen(false)} className="bp-btn text-xs px-2 py-1">✕</button>
              </div>

              {loading ? (
                <div className="text-blueprint-dim text-xs text-center py-8">Loading...</div>
              ) : drawings.length === 0 ? (
                <div className="text-blueprint-dim text-xs text-center py-8">
                  No saved drawings yet.<br />
                  Draw something and save it!
                </div>
              ) : (
                <div className="space-y-2 overflow-y-auto max-h-[calc(100vh-120px)]">
                  {drawings.map((d) => (
                    <button
                      key={d._id}
                      onClick={() => loadDrawing(d)}
                      className="w-full border border-blueprint-grid hover:border-blueprint-accent 
                                 bg-blueprint-paper/50 p-2 flex items-center gap-3 transition-colors group"
                    >
                      <div className="flex-shrink-0 border border-blueprint-grid/50 bg-blueprint-bg/50">
                        {renderThumbnail(d.points)}
                      </div>
                      <div className="text-left">
                        <div className="text-[10px] text-blueprint-white group-hover:text-blueprint-accent transition-colors">
                          {d.name || 'Untitled'}
                        </div>
                        <div className="text-[9px] text-blueprint-dim">
                          {d.circleCount} circles
                        </div>
                        <div className="text-[8px] text-blueprint-dim">
                          {new Date(d.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
