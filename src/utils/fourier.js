/**
 * Discrete Fourier Transform for complex-valued signals.
 * Input: array of {x, y} points (treated as complex: x + iy)
 * Output: array of {freq, amp, phase} sorted by amplitude descending
 */
export function dft(points) {
  const N = points.length;
  const result = [];

  for (let k = 0; k < N; k++) {
    let re = 0;
    let im = 0;

    for (let n = 0; n < N; n++) {
      const phi = (2 * Math.PI * k * n) / N;
      re += points[n].x * Math.cos(phi) + points[n].y * Math.sin(phi);
      im += points[n].y * Math.cos(phi) - points[n].x * Math.sin(phi);
    }

    re /= N;
    im /= N;

    const amp = Math.sqrt(re * re + im * im);
    const phase = Math.atan2(im, re);
    const freq = k;

    result.push({ freq, amp, phase, re, im });
  }

  // Sort by amplitude descending — biggest circles first
  result.sort((a, b) => b.amp - a.amp);
  return result;
}

/**
 * Evaluate epicycles at time t (0 to 2π).
 * Returns the chain of circle centers + final point.
 */
export function evaluateEpicycles(coefficients, t, maxCircles) {
  const circles = [];
  let x = 0;
  let y = 0;
  const count = maxCircles ? Math.min(maxCircles, coefficients.length) : coefficients.length;

  for (let i = 0; i < count; i++) {
    const c = coefficients[i];
    const prevX = x;
    const prevY = y;

    x += c.amp * Math.cos(c.freq * t + c.phase);
    y += c.amp * Math.sin(c.freq * t + c.phase);

    circles.push({
      cx: prevX,
      cy: prevY,
      radius: c.amp,
      angle: c.freq * t + c.phase,
      endX: x,
      endY: y,
      freq: c.freq,
    });
  }

  return { circles, x, y };
}

/**
 * Resample a path to have exactly N evenly-spaced points.
 */
export function resamplePath(points, N) {
  if (points.length < 2) return points;

  // Calculate total arc length
  const segments = [];
  let totalLength = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    const len = Math.sqrt(dx * dx + dy * dy);
    segments.push(len);
    totalLength += len;
  }

  if (totalLength === 0) return points.slice(0, N);

  const step = totalLength / N;
  const resampled = [{ x: points[0].x, y: points[0].y }];
  let dist = 0;
  let segIdx = 0;
  let segDist = 0;

  for (let i = 1; i < N; i++) {
    const targetDist = step * i;
    while (dist + segments[segIdx] - segDist < targetDist && segIdx < segments.length - 1) {
      dist += segments[segIdx] - segDist;
      segIdx++;
      segDist = 0;
    }
    const remaining = targetDist - dist;
    const t = (segDist + remaining) / segments[segIdx];
    const p0 = points[segIdx];
    const p1 = points[segIdx + 1] || points[segIdx];
    resampled.push({
      x: p0.x + (p1.x - p0.x) * t,
      y: p0.y + (p1.y - p0.y) * t,
    });
    segDist += remaining;
    dist = targetDist;
  }

  return resampled;
}

/**
 * Preset shapes for demo
 */
export function getPresetShape(name, cx, cy, scale) {
  const s = scale || 120;
  const N = 256;
  const points = [];

  switch (name) {
    case 'circle':
      for (let i = 0; i < N; i++) {
        const t = (i / N) * 2 * Math.PI;
        points.push({ x: cx + s * Math.cos(t), y: cy + s * Math.sin(t) });
      }
      break;

    case 'square':
      for (let i = 0; i < N; i++) {
        const t = i / N;
        let x, y;
        if (t < 0.25) { x = s; y = -s + 8 * s * t; }
        else if (t < 0.5) { x = s - 8 * s * (t - 0.25); y = s; }
        else if (t < 0.75) { x = -s; y = s - 8 * s * (t - 0.5); }
        else { x = -s + 8 * s * (t - 0.75); y = -s; }
        points.push({ x: cx + x, y: cy + y });
      }
      break;

    case 'star':
      for (let i = 0; i < N; i++) {
        const t = (i / N) * 2 * Math.PI;
        const r = s * (1 + 0.5 * Math.cos(5 * t));
        points.push({ x: cx + r * Math.cos(t), y: cy + r * Math.sin(t) });
      }
      break;

    case 'heart':
      for (let i = 0; i < N; i++) {
        const t = (i / N) * 2 * Math.PI;
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        points.push({ x: cx + x * (s / 18), y: cy + y * (s / 18) });
      }
      break;

    case 'trefoil':
      for (let i = 0; i < N; i++) {
        const t = (i / N) * 2 * Math.PI;
        const r = s * (1 + 0.5 * Math.cos(3 * t));
        points.push({ x: cx + r * Math.cos(t), y: cy + r * Math.sin(t) });
      }
      break;

    case 'pi': {
      // π symbol approximation
      const piPoints = [];
      // Top bar
      for (let i = 0; i < 40; i++) piPoints.push({ x: -0.8 + 1.6 * (i / 39), y: -0.8 });
      // Left leg
      for (let i = 0; i < 30; i++) piPoints.push({ x: -0.4, y: -0.8 + 1.6 * (i / 29) });
      // Left foot curve
      for (let i = 0; i < 15; i++) {
        const t = (i / 14) * Math.PI * 0.5;
        piPoints.push({ x: -0.4 - 0.15 * Math.sin(t), y: 0.8 + 0.15 * (1 - Math.cos(t)) });
      }
      // Back up
      for (let i = 0; i < 10; i++) piPoints.push({ x: -0.55, y: 0.95 - 1.75 * (i / 9) });
      // Right leg
      for (let i = 0; i < 10; i++) piPoints.push({ x: 0.3, y: -0.8 + 0 * (i / 9) });
      for (let i = 0; i < 30; i++) piPoints.push({ x: 0.3, y: -0.8 + 1.5 * (i / 29) });
      // Right foot curve
      for (let i = 0; i < 15; i++) {
        const t = (i / 14) * Math.PI * 0.5;
        piPoints.push({ x: 0.3 + 0.15 * Math.sin(t), y: 0.7 + 0.15 * (1 - Math.cos(t)) });
      }
      // Return
      for (let i = 0; i < 10; i++) piPoints.push({ x: 0.45, y: 0.85 - 1.65 * (i / 9) });

      for (const p of piPoints) {
        points.push({ x: cx + p.x * s, y: cy + p.y * s });
      }
      break;
    }

    default:
      return getPresetShape('star', cx, cy, scale);
  }

  return points;
}
