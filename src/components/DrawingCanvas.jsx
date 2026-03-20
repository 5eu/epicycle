import React, { useRef, useEffect, useCallback } from 'react';
import { useStore } from '../store';
import { dft, resamplePath, evaluateEpicycles } from '../utils/fourier';

const SAMPLE_COUNT = 256;

export default function DrawingCanvas() {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const isDrawingRef = useRef(false);
  const pointsRef = useRef([]);
  const timeRef = useRef(0);
  const traceRef = useRef([]);

  const {
    mode, setMode, rawPoints, setRawPoints, coefficients, setCoefficients,
    isPlaying, setIsPlaying, speed, maxCircles,
    showCircles, showRadii, showTrace, showOriginal,
    setTime, clearTrace
  } = useStore();

  const getCanvasPoint = useCallback((e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const x = (e.clientX - rect.left);
    const y = (e.clientY - rect.top);
    return { x, y };
  }, []);

  // Drawing handlers
  const handleMouseDown = useCallback((e) => {
    if (mode !== 'idle' && mode !== 'drawing') return;
    const canvas = canvasRef.current;
    const pt = getCanvasPoint(e, canvas);
    isDrawingRef.current = true;
    pointsRef.current = [pt];
    setMode('drawing');
    setRawPoints([pt]);
    traceRef.current = [];
    clearTrace();
  }, [mode, setMode, setRawPoints, getCanvasPoint, clearTrace]);

  const handleMouseMove = useCallback((e) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const pt = getCanvasPoint(e, canvas);
    pointsRef.current.push(pt);
    setRawPoints([...pointsRef.current]);
  }, [getCanvasPoint, setRawPoints]);

  const handleMouseUp = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const pts = pointsRef.current;
    if (pts.length < 10) {
      setMode('idle');
      return;
    }

    // Resample and center
    const resampled = resamplePath(pts, SAMPLE_COUNT);
    const cx = resampled.reduce((s, p) => s + p.x, 0) / resampled.length;
    const cy = resampled.reduce((s, p) => s + p.y, 0) / resampled.length;
    const centered = resampled.map(p => ({ x: p.x - cx, y: p.y - cy }));

    // DFT
    const coeffs = dft(centered);
    setCoefficients(coeffs);
    setRawPoints(resampled);
    timeRef.current = 0;
    traceRef.current = [];
    setTime(0);
    clearTrace();
    setMode('animating');
    setIsPlaying(true);
  }, [setMode, setCoefficients, setRawPoints, setIsPlaying, setTime, clearTrace]);

  // Touch support
  const handleTouchStart = useCallback((e) => {
    e.preventDefault();
    const touch = e.touches[0];
    handleMouseDown({ clientX: touch.clientX, clientY: touch.clientY });
  }, [handleMouseDown]);

  const handleTouchMove = useCallback((e) => {
    e.preventDefault();
    const touch = e.touches[0];
    handleMouseMove({ clientX: touch.clientX, clientY: touch.clientY });
  }, [handleMouseMove]);

  const handleTouchEnd = useCallback((e) => {
    e.preventDefault();
    handleMouseUp();
  }, [handleMouseUp]);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.scale(dpr, dpr);
    };

    resize();
    window.addEventListener('resize', resize);

    const render = () => {
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.clearRect(0, 0, w, h);

      const centerX = w / 2;
      const centerY = h / 2;

      const currentMode = useStore.getState().mode;
      const currentRawPoints = useStore.getState().rawPoints;
      const currentCoeffs = useStore.getState().coefficients;
      const currentIsPlaying = useStore.getState().isPlaying;
      const currentSpeed = useStore.getState().speed;
      const currentMaxCircles = useStore.getState().maxCircles;
      const currentShowCircles = useStore.getState().showCircles;
      const currentShowRadii = useStore.getState().showRadii;
      const currentShowTrace = useStore.getState().showTrace;
      const currentShowOriginal = useStore.getState().showOriginal;

      // Draw cross-hairs
      ctx.strokeStyle = 'rgba(74, 158, 255, 0.12)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(centerX, 0);
      ctx.lineTo(centerX, h);
      ctx.moveTo(0, centerY);
      ctx.lineTo(w, centerY);
      ctx.stroke();

      // Draw dimension markers
      ctx.fillStyle = 'rgba(74, 158, 255, 0.25)';
      ctx.font = '9px "Source Code Pro"';
      ctx.fillText('0,0', centerX + 4, centerY - 4);

      if (currentMode === 'drawing') {
        // Draw current stroke
        if (currentRawPoints.length > 1) {
          ctx.strokeStyle = 'rgba(0, 229, 255, 0.8)';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(currentRawPoints[0].x, currentRawPoints[0].y);
          for (let i = 1; i < currentRawPoints.length; i++) {
            ctx.lineTo(currentRawPoints[i].x, currentRawPoints[i].y);
          }
          ctx.stroke();
        }
      }

      if (currentMode === 'animating' && currentCoeffs.length > 0) {
        const cx2 = currentRawPoints.reduce((s, p) => s + p.x, 0) / currentRawPoints.length;
        const cy2 = currentRawPoints.reduce((s, p) => s + p.y, 0) / currentRawPoints.length;

        // Draw original shape (faint)
        if (currentShowOriginal && currentRawPoints.length > 1) {
          ctx.strokeStyle = 'rgba(74, 158, 255, 0.15)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(currentRawPoints[0].x, currentRawPoints[0].y);
          for (let i = 1; i < currentRawPoints.length; i++) {
            ctx.lineTo(currentRawPoints[i].x, currentRawPoints[i].y);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Evaluate epicycles
        const dt = currentIsPlaying ? (2 * Math.PI / SAMPLE_COUNT) * currentSpeed * 0.5 : 0;
        timeRef.current += dt;
        if (timeRef.current > 2 * Math.PI) {
          timeRef.current -= 2 * Math.PI;
          traceRef.current = [];
        }

        const result = evaluateEpicycles(currentCoeffs, timeRef.current, currentMaxCircles);

        // Draw circles
        if (currentShowCircles) {
          for (const c of result.circles) {
            if (c.radius < 0.5) continue;
            ctx.strokeStyle = 'rgba(74, 158, 255, 0.2)';
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.arc(c.cx + cx2, c.cy + cy2, c.radius, 0, 2 * Math.PI);
            ctx.stroke();
          }
        }

        // Draw radii
        if (currentShowRadii) {
          for (const c of result.circles) {
            if (c.radius < 0.5) continue;
            ctx.strokeStyle = 'rgba(74, 158, 255, 0.35)';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(c.cx + cx2, c.cy + cy2);
            ctx.lineTo(c.endX + cx2, c.endY + cy2);
            ctx.stroke();

            // Small dot at joint
            ctx.fillStyle = 'rgba(0, 229, 255, 0.6)';
            ctx.beginPath();
            ctx.arc(c.endX + cx2, c.endY + cy2, 2, 0, 2 * Math.PI);
            ctx.fill();
          }
        }

        // Trace point
        const traceX = result.x + cx2;
        const traceY = result.y + cy2;
        traceRef.current.push({ x: traceX, y: traceY });

        // Draw trace
        if (currentShowTrace && traceRef.current.length > 1) {
          ctx.strokeStyle = 'rgba(0, 229, 255, 0.9)';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.shadowColor = 'rgba(0, 229, 255, 0.4)';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.moveTo(traceRef.current[0].x, traceRef.current[0].y);
          for (let i = 1; i < traceRef.current.length; i++) {
            ctx.lineTo(traceRef.current[i].x, traceRef.current[i].y);
          }
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // Draw pen tip
        ctx.fillStyle = '#ff9f43';
        ctx.shadowColor = 'rgba(255, 159, 67, 0.6)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(traceX, traceY, 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Connection line from last circle to pen
        if (result.circles.length > 0) {
          const last = result.circles[result.circles.length - 1];
          ctx.strokeStyle = 'rgba(255, 159, 67, 0.5)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(last.endX + cx2, last.endY + cy2);
          ctx.lineTo(traceX, traceY);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        useStore.getState().setTime(timeRef.current);
      }

      // Idle state hint
      if (currentMode === 'idle') {
        ctx.fillStyle = 'rgba(74, 158, 255, 0.3)';
        ctx.font = '14px "Source Code Pro"';
        ctx.textAlign = 'center';
        ctx.fillText('Draw a shape to begin', centerX, centerY - 10);
        ctx.font = '11px "Source Code Pro"';
        ctx.fillStyle = 'rgba(74, 158, 255, 0.2)';
        ctx.fillText('or select a preset below', centerX, centerY + 12);
        ctx.textAlign = 'left';
      }

      animRef.current = requestAnimationFrame(render);
    };

    animRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="absolute inset-0"
      />
    </div>
  );
}
