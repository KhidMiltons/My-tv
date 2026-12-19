import { useEffect, useRef, useState } from 'react';
import { LiveCanvasStyle, WallpaperItem, WallpaperSettings } from '../types/dashboard';
import {
  computePhotoAnimationSeconds,
  computeScrimOpacity,
  getSpeedMultiplier,
} from '../utils/dashboardState';

interface LiveWallpaperProps {
  wallpaper: WallpaperItem;
  settings: WallpaperSettings;
  tvBrightness: number;
  eyeComfort: boolean;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface BokehOrb {
  x: number;
  y: number;
  r: number;
  hue: string;
  alpha: number;
  driftX: number;
  driftY: number;
  phase: number;
}

function drawProceduralFrame(
  ctx: CanvasRenderingContext2D,
  style: LiveCanvasStyle,
  w: number,
  h: number,
  t: number,
  bokeh: BokehOrb[],
  rain: RainDrop[],
  stars: Particle[],
) {
  ctx.clearRect(0, 0, w, h);

  if (style === 'aurora') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#050811');
    bg.addColorStop(0.55, '#091221');
    bg.addColorStop(1, '#070a12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle stars behind aurora
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.45 + 0.55 * Math.sin(t * 0.9 + s.phase);
      ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha * twinkle * 0.55})`;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h * 0.65, s.r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layered luminous ribbons using additive blending
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    const ribbons = [
      { yBase: 0.34, amp: 0.08, freq: 2.1, speed: 0.45, color: 'rgba(20, 184, 166, 0.38)', width: 0.3 },
      { yBase: 0.42, amp: 0.1, freq: 1.7, speed: -0.35, color: 'rgba(56, 189, 248, 0.32)', width: 0.34 },
      { yBase: 0.28, amp: 0.06, freq: 2.6, speed: 0.28, color: 'rgba(99, 102, 241, 0.28)', width: 0.28 },
      { yBase: 0.56, amp: 0.07, freq: 1.4, speed: 0.22, color: 'rgba(245, 158, 11, 0.16)', width: 0.24 },
    ];

    for (const r of ribbons) {
      ctx.beginPath();
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const px = (i / steps) * w;
        const nx = i / steps;
        const wave =
          Math.sin(nx * r.freq * Math.PI + t * r.speed) * h * r.amp +
          Math.cos(nx * (r.freq + 1.1) * Math.PI - t * r.speed * 0.7) * h * (r.amp * 0.45);
        const py = h * r.yBase + wave;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, h * (r.yBase - r.width), 0, h * (r.yBase + r.width));
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.35, r.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fill();
    }

    ctx.restore();

    // Horizon silhouette
    const ridge = ctx.createLinearGradient(0, h * 0.72, 0, h);
    ridge.addColorStop(0, 'rgba(6, 9, 16, 0)');
    ridge.addColorStop(1, 'rgba(4, 6, 11, 0.92)');
    ctx.fillStyle = ridge;
    ctx.fillRect(0, h * 0.7, w, h * 0.3);
    return;
  }

  if (style === 'rain-bokeh') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#090b10');
    bg.addColorStop(0.55, '#10131b');
    bg.addColorStop(1, '#08090d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const orb of bokeh) {
      const ox = ((orb.x + Math.sin(t * 0.16 + orb.phase) * orb.driftX + 1.2) % 1.2 - 0.1) * w;
      const oy = ((orb.y + Math.cos(t * 0.12 + orb.phase) * orb.driftY + 1.2) % 1.2 - 0.1) * h;
      const radius = orb.r * Math.min(w, h);
      const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, radius);
      grad.addColorStop(0, `rgba(${orb.hue}, ${orb.alpha})`);
      grad.addColorStop(0.55, `rgba(${orb.hue}, ${orb.alpha * 0.3})`);
      grad.addColorStop(1, `rgba(${orb.hue}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ox, oy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.16)';
    ctx.lineWidth = 1;
    for (const d of rain) {
      const rx = ((d.x + t * d.speed * 0.04) % 1.1 - 0.05) * w;
      const ry = ((d.y + t * d.speed * 0.18) % 1.2 - 0.1) * h;
      ctx.globalAlpha = d.alpha;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + d.len * 0.18, ry + d.len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return;
  }

  if (style === 'nebula') {
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    bg.addColorStop(0, '#101524');
    bg.addColorStop(0.6, '#090c15');
    bg.addColorStop(1, '#040509');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const clouds = [
      { cx: 0.28 + Math.sin(t * 0.12) * 0.05, cy: 0.42 + Math.cos(t * 0.09) * 0.04, r: 0.45, c: '217, 119, 6', a: 0.16 },
      { cx: 0.72 + Math.cos(t * 0.1) * 0.06, cy: 0.52 + Math.sin(t * 0.08) * 0.05, r: 0.48, c: '56, 189, 248', a: 0.15 },
      { cx: 0.5 + Math.sin(t * 0.07) * 0.04, cy: 0.28 + Math.cos(t * 0.11) * 0.04, r: 0.38, c: '148, 163, 184', a: 0.12 },
    ];
    for (const cl of clouds) {
      const gr = ctx.createRadialGradient(cl.cx * w, cl.cy * h, 0, cl.cx * w, cl.cy * h, cl.r * Math.min(w, h));
      gr.addColorStop(0, `rgba(${cl.c}, ${cl.a})`);
      gr.addColorStop(0.6, `rgba(${cl.c}, ${cl.a * 0.25})`);
      gr.addColorStop(1, `rgba(${cl.c}, 0)`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();

    for (const s of stars) {
      const sx = ((s.x + t * s.vx * 0.08 + 1) % 1) * w;
      const sy = ((s.y + t * s.vy * 0.05 + 1) % 1) * h;
      const twinkle = 0.5 + 0.5 * Math.sin(t * 1.1 + s.phase);
      ctx.fillStyle = `rgba(248, 250, 252, ${s.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // ember-waves
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#09070a');
  bg.addColorStop(0.6, '#140f12');
  bg.addColorStop(1, '#080608');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  for (let i = 0; i < 6; i++) {
    const ratio = i / 5;
    ctx.beginPath();
    const baseY = h * (0.28 + ratio * 0.58);
    for (let x = 0; x <= w; x += Math.max(18, w / 48)) {
      const nx = x / w;
      const y =
        baseY +
        Math.sin(nx * 4.5 + t * (0.28 + ratio * 0.14) + i * 0.9) * (h * 0.045) +
        Math.cos(nx * 2.4 - t * 0.22 + i) * (h * 0.025);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, baseY - 60, 0, baseY + 140);
    grad.addColorStop(0, `rgba(234, 88, 12, ${0.06 + ratio * 0.05})`);
    grad.addColorStop(0.45, `rgba(120, 53, 15, ${0.08 + ratio * 0.04})`);
    grad.addColorStop(1, 'rgba(10, 7, 9, 0.25)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = `rgba(251, 191, 36, ${0.05 + (1 - ratio) * 0.06})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

export function LiveWallpaper({
  wallpaper,
  settings,
  tvBrightness,
  eyeComfort,
}: LiveWallpaperProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [imageError, setImageError] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const activeImageUrl =
    wallpaper.kind === 'custom' ? settings.customImageUrl ?? undefined : wallpaper.imageUrl;
  const isCustomVideo =
    wallpaper.kind === 'custom' &&
    settings.customMediaType === 'video' &&
    Boolean(activeImageUrl);

  useEffect(() => {
    setImageError(false);
  }, [activeImageUrl]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const isAnimated = settings.motionEnabled && !prefersReducedMotion;
  const speedMultiplier = getSpeedMultiplier(settings.speed);

  // Sync uploaded live video wallpaper playback speed & pause state
  useEffect(() => {
    if (!isCustomVideo || !videoRef.current) return;
    const vid = videoRef.current;
    vid.playbackRate = speedMultiplier === 0.5 ? 0.65 : speedMultiplier === 1.75 ? 1.4 : 1;
    if (isAnimated) {
      void vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isCustomVideo, isAnimated, speedMultiplier, activeImageUrl]);

  // Procedural live canvas wallpaper
  useEffect(() => {
    if (wallpaper.kind !== 'live-canvas') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const style: LiveCanvasStyle = wallpaper.canvasStyle ?? 'aurora';

    // Deterministic pseudo-random seeds so frames are clean and flicker-free
    const stars: Particle[] = Array.from({ length: 85 }, (_, i) => ({
      x: ((i * 73.13) % 100) / 100,
      y: ((i * 41.79) % 100) / 100,
      r: 0.7 + ((i * 19) % 14) / 10,
      vx: 0.015 + ((i * 7) % 10) * 0.004,
      vy: 0.005 + ((i * 3) % 6) * 0.002,
      alpha: 0.25 + ((i * 23) % 60) / 100,
      phase: i * 0.71,
    }));

    const bokeh: BokehOrb[] = [
      { x: 0.16, y: 0.58, r: 0.22, hue: '245, 158, 11', alpha: 0.2, driftX: 0.05, driftY: 0.04, phase: 0.2 },
      { x: 0.38, y: 0.44, r: 0.18, hue: '251, 191, 36', alpha: 0.15, driftX: 0.06, driftY: 0.03, phase: 1.5 },
      { x: 0.64, y: 0.36, r: 0.25, hue: '148, 163, 184', alpha: 0.14, driftX: 0.04, driftY: 0.05, phase: 2.9 },
      { x: 0.82, y: 0.62, r: 0.2, hue: '234, 88, 12', alpha: 0.17, driftX: 0.05, driftY: 0.04, phase: 4.1 },
      { x: 0.52, y: 0.74, r: 0.24, hue: '56, 189, 248', alpha: 0.1, driftX: 0.03, driftY: 0.03, phase: 5.2 },
    ];

    const rain: RainDrop[] = Array.from({ length: 70 }, (_, i) => ({
      x: ((i * 37.9) % 100) / 100,
      y: ((i * 61.3) % 100) / 100,
      len: 18 + (i % 6) * 7,
      speed: 0.7 + (i % 5) * 0.25,
      alpha: 0.2 + (i % 4) * 0.15,
    }));

    let rafId = 0;
    let elapsed = 8; // Start on a lush mid-motion frame
    let lastTs = performance.now();
    let lastDrawTs = 0;
    const targetFrameMs = 42; // ~24fps cinema cadence for calm ambient gradients

    const resize = () => {
      const renderScale = 0.65;
      const cw = Math.max(320, Math.floor(window.innerWidth * renderScale));
      const ch = Math.max(180, Math.floor(window.innerHeight * renderScale));
      canvas.width = cw;
      canvas.height = ch;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawProceduralFrame(ctx, style, cw, ch, elapsed, bokeh, rain, stars);
    };

    resize();
    window.addEventListener('resize', resize);

    if (isAnimated) {
      const tick = (now: number) => {
        if (now - lastDrawTs >= targetFrameMs) {
          const dt = Math.min(0.12, (now - lastTs) / 1000);
          lastTs = now;
          lastDrawTs = now;
          elapsed += dt * speedMultiplier;
          drawProceduralFrame(ctx, style, canvas.width, canvas.height, elapsed, bokeh, rain, stars);
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [wallpaper.kind, wallpaper.canvasStyle, isAnimated, speedMultiplier]);

  // Ambient floating dust / light motes overlay
  useEffect(() => {
    if (!settings.particles) return;
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motes: Particle[] = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 53.7) % 100) / 100,
      y: ((i * 29.1) % 100) / 100,
      r: 0.9 + (i % 4) * 0.65,
      vx: 0.004 + (i % 5) * 0.0018,
      vy: -0.006 - (i % 4) * 0.0022,
      alpha: 0.14 + (i % 5) * 0.06,
      phase: i * 1.15,
    }));

    let rafId = 0;
    let t = 4;
    let lastTs = performance.now();
    let lastDrawTs = 0;
    const targetFrameMs = 65;

    const drawMotes = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        const mx = ((m.x + t * m.vx + 10) % 1) * w;
        const my = ((m.y + t * m.vy + 10) % 1) * h;
        const pulse = 0.55 + 0.45 * Math.sin(t * 0.8 + m.phase);
        ctx.fillStyle = `rgba(255, 248, 231, ${m.alpha * pulse})`;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const resize = () => {
      const renderScale = 0.75;
      canvas.width = Math.max(320, Math.floor(window.innerWidth * renderScale));
      canvas.height = Math.max(180, Math.floor(window.innerHeight * renderScale));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      drawMotes();
    };

    resize();
    window.addEventListener('resize', resize);

    if (isAnimated) {
      const tick = (now: number) => {
        if (now - lastDrawTs >= targetFrameMs) {
          const dt = Math.min(0.12, (now - lastTs) / 1000);
          lastTs = now;
          lastDrawTs = now;
          t += dt * speedMultiplier;
          drawMotes();
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [settings.particles, isAnimated, speedMultiplier]);

  const scrimOpacity = computeScrimOpacity(settings.dimness);
  const brightnessDarken = Math.max(0, (100 - tvBrightness) * 0.0055);
  const photoDurationSec = computePhotoAnimationSeconds(settings.speed);

  return (
    <div
      data-testid="live-wallpaper"
      data-wallpaper={wallpaper.id}
      data-wallpaper-motion={isAnimated ? 'running' : 'paused'}
      className="fixed inset-0 z-0 overflow-hidden bg-[#080A0F] pointer-events-none"
      aria-hidden="true"
    >
      {/* Wallpaper base layer */}
      <div
        className="absolute inset-0 transition-[filter] duration-300"
        style={{
          filter: settings.blur > 0 ? `blur(${settings.blur}px)` : undefined,
          transform: settings.blur > 0 ? 'scale(1.06)' : undefined,
        }}
      >
        {wallpaper.kind === 'live-canvas' ? (
          <canvas ref={canvasRef} className="w-full h-full block" />
        ) : isCustomVideo && activeImageUrl ? (
          <video
            ref={videoRef}
            src={activeImageUrl}
            autoPlay={isAnimated}
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
          />
        ) : activeImageUrl && !imageError ? (
          <div
            className="w-full h-full"
            style={{ background: wallpaper.previewGradient }}
          >
            <img
              src={activeImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className={`w-full h-full object-cover ${isAnimated ? 'live-photo-motion' : ''}`}
              style={
                isAnimated
                  ? { animationDuration: `${photoDurationSec}s` }
                  : { transform: 'scale(1.03)' }
              }
            />
          </div>
        ) : (
          <div
            className="w-full h-full"
            style={{ background: wallpaper.previewGradient }}
          />
        )}
      </div>

      {/* Ambient floating light motes */}
      {settings.particles && (
        <canvas ref={particleCanvasRef} className="absolute inset-0 w-full h-full block" />
      )}

      {/* Subtle measured scrim preserving 4K car clarity while ensuring legibility */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background:
            'linear-gradient(180deg, rgba(6, 8, 14, 0.55) 0%, rgba(6, 8, 14, 0.16) 45%, rgba(6, 8, 14, 0.68) 100%)',
          opacity: scrimOpacity,
        }}
      />

      {/* Base dimming layer driven by TV brightness control */}
      <div
        className="absolute inset-0 transition-opacity duration-200"
        style={{
          backgroundColor: '#040509',
          opacity: Math.min(0.58, brightnessDarken + scrimOpacity * 0.1),
        }}
      />

      {/* Warm Eye Comfort filter */}
      {eyeComfort && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            backgroundColor: 'rgba(245, 158, 11, 0.12)',
            mixBlendMode: 'multiply',
          }}
        />
      )}
    </div>
  );
}
