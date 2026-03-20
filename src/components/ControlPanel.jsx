import React from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import { dft, resamplePath, getPresetShape } from '../utils/fourier';

const PRESETS = [
  { name: 'circle', label: '○', title: 'Circle' },
  { name: 'square', label: '□', title: 'Square' },
  { name: 'star', label: '☆', title: 'Star' },
  { name: 'heart', label: '♡', title: 'Heart' },
  { name: 'trefoil', label: '✿', title: 'Trefoil' },
  { name: 'pi', label: 'π', title: 'Pi' },
];

export default function ControlPanel() {
  const {
    mode, reset, setMode, setRawPoints, setCoefficients,
    isPlaying, setIsPlaying, speed, setSpeed,
    maxCircles, setMaxCircles, coefficients,
    showCircles, toggleCircles, showRadii, toggleRadii,
    showTrace, toggleTrace, showOriginal, toggleOriginal,
    clearTrace, setTime,
  } = useStore();

  const loadPreset = (name) => {
    // Get canvas center from DOM
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;

    const points = getPresetShape(name, cx, cy, Math.min(cx, cy) * 0.45);
    const resampled = resamplePath(points, 256);
    const centerX = resampled.reduce((s, p) => s + p.x, 0) / resampled.length;
    const centerY = resampled.reduce((s, p) => s + p.y, 0) / resampled.length;
    const centered = resampled.map(p => ({ x: p.x - centerX, y: p.y - centerY }));

    const coeffs = dft(centered);
    setRawPoints(resampled);
    setCoefficients(coeffs);
    clearTrace();
    setTime(0);
    setMode('animating');
    setIsPlaying(true);
  };

  const saveToGallery = async () => {
    try {
      const rawPts = useStore.getState().rawPoints;
      const res = await fetch('/api/drawings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          points: rawPts,
          circleCount: maxCircles,
          name: `Drawing ${new Date().toLocaleTimeString()}`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        alert(`Saved! Share: ${window.location.origin}?id=${data.shortId}`);
      }
    } catch (err) {
      console.error('Save failed:', err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className="absolute right-4 top-4 w-56 z-10"
    >
      {/* Title Block */}
      <div className="mb-3 border border-blueprint-grid px-3 py-2 bg-blueprint-bg/80 backdrop-blur-sm">
        <div className="text-[10px] text-blueprint-dim tracking-[0.2em] uppercase">Fourier Series</div>
        <div className="text-lg font-display text-blueprint-accent glow-text tracking-wider">EPICYCLE</div>
        <div className="text-[9px] text-blueprint-dim mt-0.5">Drawing Machine v1.0</div>
      </div>

      {/* Presets */}
      <div className="border border-blueprint-grid px-3 py-2 bg-blueprint-bg/80 backdrop-blur-sm mb-2">
        <div className="text-[9px] text-blueprint-dim tracking-[0.15em] uppercase mb-2">Presets</div>
        <div className="grid grid-cols-6 gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              onClick={() => loadPreset(p.name)}
              title={p.title}
              className="bp-btn text-center text-base py-1.5 px-0"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Playback Controls */}
      {mode === 'animating' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="border border-blueprint-grid px-3 py-2 bg-blueprint-bg/80 backdrop-blur-sm mb-2"
        >
          <div className="text-[9px] text-blueprint-dim tracking-[0.15em] uppercase mb-2">Playback</div>

          <div className="flex gap-1 mb-3">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`bp-btn flex-1 ${isPlaying ? 'active' : ''}`}
            >
              {isPlaying ? '⏸ Pause' : '▶ Play'}
            </button>
            <button
              onClick={() => { reset(); }}
              className="bp-btn warm"
            >
              ✕ Clear
            </button>
          </div>

          {/* Speed */}
          <div className="mb-3">
            <div className="flex justify-between mb-1">
              <span className="text-[9px] text-blueprint-dim">SPEED</span>
              <span className="text-[10px] text-blueprint-line">{speed.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="5"
              step="0.1"
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-full h-1 bg-blueprint-grid rounded-none appearance-none cursor-pointer
                         [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 
                         [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-blueprint-accent 
                         [&::-webkit-slider-thumb]:rounded-none [&::-webkit-slider-thumb]:cursor-pointer
                         [&::-webkit-slider-thumb]:shadow-[0_0_6px_rgba(0,229,255,0.5)]"
            />
          </div>

          {/* Circle Count */}
          <div className="mb-3">
            <div className="flex justify-between mb-1">
              <span className="text-[9px] text-blueprint-dim">CIRCLES</span>
              <span className="text-[10px] text-blueprint-line">
                {maxCircles} / {coefficients.length}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max={coefficients.length || 100}
              step="1"
              value={maxCircles}
              onChange={(e) => {
                setMaxCircles(parseInt(e.target.value));
                clearTrace();
              }}
              className="w-full h-1 bg-blueprint-grid rounded-none appearance-none cursor-pointer
                         [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 
                         [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-blueprint-accent 
                         [&::-webkit-slider-thumb]:rounded-none [&::-webkit-slider-thumb]:cursor-pointer
                         [&::-webkit-slider-thumb]:shadow-[0_0_6px_rgba(0,229,255,0.5)]"
            />
          </div>

          {/* Toggle Switches */}
          <div className="space-y-1">
            {[
              { label: 'Circles', active: showCircles, toggle: toggleCircles },
              { label: 'Radii', active: showRadii, toggle: toggleRadii },
              { label: 'Trace', active: showTrace, toggle: toggleTrace },
              { label: 'Original', active: showOriginal, toggle: toggleOriginal },
            ].map(({ label, active, toggle }) => (
              <button
                key={label}
                onClick={toggle}
                className="flex items-center gap-2 w-full text-left text-[10px] py-0.5 group"
              >
                <span className={`inline-block w-3 h-3 border ${
                  active
                    ? 'bg-blueprint-accent/30 border-blueprint-accent'
                    : 'bg-transparent border-blueprint-dim'
                }`}>
                  {active && <span className="block w-1.5 h-1.5 bg-blueprint-accent m-[2px]" />}
                </span>
                <span className={active ? 'text-blueprint-white' : 'text-blueprint-dim'}>
                  {label}
                </span>
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Save / Share */}
      {mode === 'animating' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="border border-blueprint-grid px-3 py-2 bg-blueprint-bg/80 backdrop-blur-sm"
        >
          <button onClick={saveToGallery} className="bp-btn w-full warm">
            ⬆ Save to Gallery
          </button>
        </motion.div>
      )}

      {/* Info */}
      {mode === 'animating' && coefficients.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-2 px-3 py-2 border border-blueprint-grid bg-blueprint-bg/80 backdrop-blur-sm"
        >
          <div className="text-[9px] text-blueprint-dim tracking-[0.15em] uppercase mb-1">Analysis</div>
          <div className="text-[10px] text-blueprint-line space-y-0.5">
            <div>Harmonics: <span className="text-blueprint-accent">{coefficients.length}</span></div>
            <div>Active: <span className="text-blueprint-accent">{Math.min(maxCircles, coefficients.length)}</span></div>
            <div>Max Amp: <span className="text-blueprint-accent">{coefficients[0]?.amp.toFixed(1)}</span></div>
            <div>Min Amp: <span className="text-blueprint-accent">{coefficients[coefficients.length - 1]?.amp.toFixed(3)}</span></div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
