import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ORANGE, figure, type Face } from '../lib/avatarModel';

const LIGHT = [-0.4, 0.45, 0.8];
const TILT = 0.08; // look very slightly down, so the floor reads as a floor

function draw(canvas: HTMLCanvasElement, faces: Face[], degrees: number) {
  const ctx = canvas.getContext('2d');
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!ctx || !width || !height) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  const angle = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [tc, ts] = [Math.cos(TILT), Math.sin(TILT)];
  const turn = ([x, y, z]: number[]) => {
    const rx = x * cos + z * sin;
    const rz = -x * sin + z * cos;
    return [rx, y * tc - rz * ts, y * ts + rz * tc];
  };
  const scale = Math.min(height / 240, width / 95);
  const base = height / 2 + 104 * scale;
  const screen = ([x, y]: number[]) => [width / 2 + x * scale, base - y * scale] as const;

  // Floor disc.
  ctx.fillStyle = 'rgba(127,127,127,0.18)';
  ctx.beginPath();
  ctx.ellipse(width / 2, base, 38 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const visible = faces.map((f) => ({ f, normal: turn(f.normal), points: f.points.map(turn) }))
    .filter((item) => item.normal[2] > 0)
    .map((item) => ({ ...item, depth: item.points.reduce((sum, p) => sum + p[2], 0) / item.points.length }))
    .sort((a, b) => a.depth - b.depth);

  for (const { f, normal, points } of visible) {
    const light = 0.68 + 0.42 * Math.max(0, normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]);
    const colour = `rgb(${f.colour.map((c) => Math.min(255, Math.round(c * light))).join(',')})`;
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(...screen(p)) : ctx.moveTo(...screen(p))));
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = colour;
    ctx.lineWidth = 0.8; // closes hairline gaps between neighbouring faces
    ctx.fill();
    ctx.stroke();
    if (f.piping !== undefined) {
      ctx.beginPath();
      ctx.moveTo(...screen(points[f.piping]));
      ctx.lineTo(...screen(points[f.piping + 1]));
      ctx.strokeStyle = `rgb(${ORANGE.join(',')})`;
      ctx.lineWidth = Math.max(1.5, scale * 0.9);
      ctx.stroke();
    }
  }
}

/** Drag sideways (or use the arrow keys) to turn him all the way round. `still` is a plain picture. */
export function Avatar3D({ level, label = '', still = false }: { level: number; label?: string; still?: boolean }) {
  const faces = useMemo(() => figure(level), [level]);
  const ref = useRef<HTMLCanvasElement>(null);
  const lastX = useRef<number | null>(null);
  const [degrees, setDegrees] = useState(0);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const paint = () => draw(canvas, faces, degrees);
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [faces, degrees]);

  const turnBy = (amount: number) => setDegrees((d) => (((d + amount) % 360) + 360) % 360);

  const move = (event: PointerEvent) => {
    if (lastX.current === null) return;
    turnBy((event.clientX - lastX.current) * 0.8);
    lastX.current = event.clientX;
  };

  const key = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turnBy(event.key === 'ArrowRight' ? 15 : -15);
  };

  if (still) return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full" />;

  return (
    <canvas
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={Math.round(degrees) % 360}
      aria-valuetext={`Turned ${Math.round(degrees) % 360} degrees`}
      className="absolute inset-0 size-full touch-none cursor-grab active:cursor-grabbing"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        lastX.current = event.clientX;
      }}
      onPointerMove={move}
      onPointerUp={() => (lastX.current = null)}
      onPointerCancel={() => (lastX.current = null)}
      onKeyDown={key}
    />
  );
}
