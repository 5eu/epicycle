import React, { useEffect } from 'react';
import { useStore } from './store';
import DrawingCanvas from './components/DrawingCanvas';
import ControlPanel from './components/ControlPanel';
import GalleryPanel from './components/GalleryPanel';
import FrequencySpectrum from './components/FrequencySpectrum';
import { dft, resamplePath, getPresetShape } from './utils/fourier';

export default function App() {
  const { mode, setRawPoints, setCoefficients, setMode, setIsPlaying, clearTrace, setTime } = useStore();

  // Load shared drawing from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (id) {
      fetch(`/api/drawings/${id}`)
        .then(res => res.json())
        .then(data => {
          if (data.points) {
            const resampled = resamplePath(data.points, 256);
            const cx = resampled.reduce((s, p) => s + p.x, 0) / resampled.length;
            const cy = resampled.reduce((s, p) => s + p.y, 0) / resampled.length;
            const centered = resampled.map(p => ({ x: p.x - cx, y: p.y - cy }));

            const canvas = document.querySelector('canvas');
            const rect = canvas?.getBoundingClientRect();
            const offsetX = rect ? rect.width / 2 : 400;
            const offsetY = rect ? rect.height / 2 : 300;
            const recentered = resampled.map(p => ({
              x: p.x - cx + offsetX,
              y: p.y - cy + offsetY,
            }));

            setRawPoints(recentered);
            setCoefficients(dft(centered));
            clearTrace();
            setTime(0);
            setMode('animating');
            setIsPlaying(true);
          }
        })
        .catch(() => {});
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (e.key === ' ') {
        e.preventDefault();
        const state = useStore.getState();
        if (state.mode === 'animating') {
          state.setIsPlaying(!state.isPlaying);
        }
      }
      if (e.key === 'Escape') {
        useStore.getState().reset();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="relative w-full h-screen blueprint-bg scanlines fold-lines overflow-hidden">
      {/* Corner registration marks */}
      <div className="absolute top-3 left-3 w-8 h-8 border-l border-t border-blueprint-dim/30 z-10" />
      <div className="absolute top-3 right-3 w-8 h-8 border-r border-t border-blueprint-dim/30 z-10" />
      <div className="absolute bottom-3 left-3 w-8 h-8 border-l border-b border-blueprint-dim/30 z-10" />
      <div className="absolute bottom-3 right-3 w-8 h-8 border-r border-b border-blueprint-dim/30 z-10" />

      {/* Title stamp */}
      <div className="absolute top-4 left-16 z-10">
        <div className="text-[8px] text-blueprint-dim/40 tracking-[0.3em] uppercase">
          Discrete Fourier Transform · Visualization · Interactive
        </div>
      </div>

      {/* Drawing number stamp */}
      <div className="absolute bottom-4 right-16 z-10 text-right">
        <div className="text-[8px] text-blueprint-dim/30 tracking-[0.2em] uppercase">
          DWG NO. EP-{new Date().getFullYear()}-{String(new Date().getMonth() + 1).padStart(2, '0')}
        </div>
        <div className="text-[8px] text-blueprint-dim/30">
          Scale: 1:1 · Units: px
        </div>
      </div>

      {/* Keyboard shortcuts hint */}
      {mode === 'animating' && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 text-[9px] text-blueprint-dim/40">
          [SPACE] play/pause · [ESC] clear
        </div>
      )}

      <DrawingCanvas />
      <ControlPanel />
      <GalleryPanel />
      <FrequencySpectrum />
    </div>
  );
}
