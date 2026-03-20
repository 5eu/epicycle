# Epicycle — Fourier Drawing Machine

> Draw any shape → watch rotating circles reconstruct it through Fourier series.

## What is this?

A visual, interactive explanation of the Discrete Fourier Transform. Draw freehand or pick a preset shape, and the app decomposes it into a series of rotating circles (epicycles) that trace out your original drawing.

Inspired by **3Blue1Brown's** "But what is a Fourier series?" and **Mathologer's** epicycle animations.

## Features

- 🎨 **Freehand drawing** — draw any shape on the blueprint canvas
- ⭕ **Epicycle animation** — watch circles reconstruct your drawing in real-time
- 📊 **Frequency spectrum** — see the amplitude distribution of harmonics
- 🎛️ **Circle count slider** — adjust how many harmonics to use (1 → all)
- ⏯️ **Playback controls** — play/pause, speed adjustment
- 👁️ **Toggle layers** — show/hide circles, radii, trace, original shape
- 📐 **6 preset shapes** — circle, square, star, heart, trefoil, π
- 💾 **Gallery** — save drawings to MongoDB, share via link
- 🖥️ **Blueprint aesthetic** — technical drawing paper with grid, registration marks, DWG stamps

## Tech Stack

- React 18 + Vite
- Canvas 2D (DPR-adapted)
- Custom DFT engine (no library)
- Framer Motion animations
- Tailwind CSS
- Express + Mongoose (MongoDB)
- Zustand state management

## Math

The core algorithm:
1. User draws N points as complex numbers (x + iy)
2. Discrete Fourier Transform computes N frequency coefficients
3. Each coefficient = one rotating circle (amplitude = radius, frequency = rotation speed)
4. Sorted by amplitude → biggest circles first
5. Animation evaluates the epicycle chain at each time step

## Run

```bash
npm install
npm run dev
```

Frontend: http://localhost:5173
Backend: http://localhost:3001

## Keyboard Shortcuts

- `Space` — play/pause animation
- `Esc` — clear and reset
