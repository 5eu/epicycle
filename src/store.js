import { create } from 'zustand';

export const useStore = create((set, get) => ({
  // App state
  mode: 'idle', // idle | drawing | animating | gallery
  
  // Drawing
  rawPoints: [],
  coefficients: [],
  
  // Animation
  isPlaying: false,
  time: 0,
  speed: 1,
  maxCircles: 50,
  tracePath: [],
  showCircles: true,
  showRadii: true,
  showTrace: true,
  showOriginal: true,
  
  // Gallery
  gallery: [],
  
  // Actions
  setMode: (mode) => set({ mode }),
  setRawPoints: (rawPoints) => set({ rawPoints }),
  setCoefficients: (coefficients) => set({ coefficients }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setTime: (time) => set({ time }),
  setSpeed: (speed) => set({ speed }),
  setMaxCircles: (maxCircles) => set({ maxCircles }),
  addTracePoint: (point) => set((s) => ({ tracePath: [...s.tracePath, point] })),
  clearTrace: () => set({ tracePath: [] }),
  toggleCircles: () => set((s) => ({ showCircles: !s.showCircles })),
  toggleRadii: () => set((s) => ({ showRadii: !s.showRadii })),
  toggleTrace: () => set((s) => ({ showTrace: !s.showTrace })),
  toggleOriginal: () => set((s) => ({ showOriginal: !s.showOriginal })),
  setGallery: (gallery) => set({ gallery }),
  
  reset: () => set({
    mode: 'idle',
    rawPoints: [],
    coefficients: [],
    isPlaying: false,
    time: 0,
    tracePath: [],
  }),
}));
