import React, { useRef, useEffect } from 'react';
import { useStore } from '../store';

export default function FrequencySpectrum() {
  const canvasRef = useRef(null);
  const { coefficients, maxCircles, mode } = useStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || mode !== 'animating' || coefficients.length === 0) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.parentElement.clientWidth;
    const h = 80;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, w, h);

    // Draw spectrum bars
    const maxAmp = coefficients[0]?.amp || 1;
    const barCount = Math.min(coefficients.length, 128);
    const barWidth = Math.max(1, (w - 20) / barCount - 1);

    for (let i = 0; i < barCount; i++) {
      const c = coefficients[i];
      const barH = (c.amp / maxAmp) * (h - 20);
      const x = 10 + i * (barWidth + 1);
      const y = h - 10 - barH;

      const isActive = i < maxCircles;
      ctx.fillStyle = isActive
        ? `rgba(0, 229, 255, ${0.3 + 0.7 * (c.amp / maxAmp)})`
        : 'rgba(74, 158, 255, 0.12)';
      ctx.fillRect(x, y, barWidth, barH);

      // Glow on active
      if (isActive && c.amp / maxAmp > 0.1) {
        ctx.shadowColor = 'rgba(0, 229, 255, 0.3)';
        ctx.shadowBlur = 4;
        ctx.fillRect(x, y, barWidth, barH);
        ctx.shadowBlur = 0;
      }
    }

    // Labels
    ctx.fillStyle = 'rgba(74, 158, 255, 0.3)';
    ctx.font = '8px "Source Code Pro"';
    ctx.fillText('FREQ →', w - 50, h - 2);
    ctx.fillText('AMP ↑', 2, 10);

    // Cutoff line
    if (maxCircles < coefficients.length) {
      const cutX = 10 + maxCircles * (barWidth + 1);
      ctx.strokeStyle = 'rgba(255, 159, 67, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cutX, 0);
      ctx.lineTo(cutX, h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(255, 159, 67, 0.6)';
      ctx.font = '8px "Source Code Pro"';
      ctx.fillText(`n=${maxCircles}`, cutX + 3, 10);
    }
  }, [coefficients, maxCircles, mode]);

  if (mode !== 'animating') return null;

  return (
    <div className="absolute left-4 bottom-16 right-64 z-10">
      <div className="border border-blueprint-grid bg-blueprint-bg/80 backdrop-blur-sm px-2 py-1.5">
        <div className="text-[8px] text-blueprint-dim tracking-[0.15em] uppercase mb-1">
          Frequency Spectrum — Amplitude Distribution
        </div>
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}
