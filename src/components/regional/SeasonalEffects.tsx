"use client";
import React, { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { boundaryOpacity, effectiveRegionHeight, particleCount, shouldAnimate, type EffectSpec } from "@/lib/regional/effects";

/* Seasonal particle layer (canvas): snowfall, fireworks/confetti, floating
   lanterns, golden particles, leaves, petals, sunlight. Mounted ONLY
   inside the homepage hero container as an absolutely positioned,
   overflow-hidden overlay — never fixed, never on body/viewport/layout,
   so it scrolls away with the hero and never covers the portfolio
   preview or lower sections.
   Safety/perf: pointer-events none, transparent, no layout impact,
   behind hero content; pauses when the tab is hidden; reduced density
   on mobile; prefers-reduced-motion renders one static frame; every
   frame/timer/listener/observer is cleaned up on unmount or spec
   change, so toggling effects off stops all background work. */
export default function SeasonalEffects({ spec, density = 1 }:
  { spec: EffectSpec; density?: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();
  const light = resolvedTheme === "light";
  const specKey = `${spec.kind}|${spec.colors.join(",")}|${JSON.stringify(spec.config)}`;

  useEffect(() => {
    const canvas = ref.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const cfg = spec.config;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let W = 0, H = 0, regionH = 0;
    const resize = () => {
      // Canvas is sized to the hero container, not the viewport.
      W = wrap.clientWidth || 600;
      H = wrap.clientHeight || 200;
      regionH = effectiveRegionHeight(cfg, W) * H;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const pick = () => spec.colors[Math.floor(Math.random() * spec.colors.length)];
    const count = particleCount(cfg, W, density);
    interface P { x: number; y: number; vx: number; vy: number; r: number;
      c: string; rot: number; vr: number; life: number; age: number; sway: number }
    /* Boundary: particles exist only inside the hero container and fade
       out by hero-relative height — preview/lower sections stay clear. */
    const spawnX = () => cfg.position === "top-corners"
      ? (Math.random() < 0.5 ? rand(0, W * 0.22) : rand(W * 0.78, W))
      : rand(0, W);
    const spawn = (anywhere = false): P => {
      const base = { x: spawnX(), rot: rand(0, Math.PI * 2), vr: rand(-0.02, 0.02),
        c: pick(), life: rand(0.55, 1), age: 0, sway: rand(0.5, 1.6),
        r: rand(cfg.size[0], cfg.size[1]) };
      const s = cfg.animationSpeed;
      switch (cfg.movement) {
        case "rise": return { ...base, y: anywhere ? rand(0, regionH) : regionH,
          vx: rand(-0.12, 0.12) * s, vy: rand(-0.45, -0.2) * s };
        case "burst": return { ...base, y: anywhere ? rand(0, regionH) : -8,
          vx: rand(-0.5, 0.5) * s, vy: rand(0.7, 1.7) * s };
        case "drift": return { ...base, y: anywhere ? rand(0, regionH) : rand(-8, regionH * 0.5),
          vx: rand(-0.15, 0.15) * s, vy: rand(-0.12, 0.25) * s };
        default: return { ...base, y: anywhere ? rand(0, regionH) : -6,
          vx: rand(-0.25, 0.25) * s, // snow/leaves/petals fall + sway below
          vy: (spec.kind === "snow" ? rand(0.35, 0.95) : rand(0.4, 0.9)) * s };
      }
    };
    let parts: P[] = Array.from({ length: count }, () => spawn(true));
    const drawCrescent = () => {
      if (spec.kind !== "lanterns") return;
      ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = "#f6c453";
      const cx = W - 46, cy = Math.min(84, H * 0.18);
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath(); ctx.arc(cx + 7, cy - 4, 13, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    const draw = (p: P) => {
      ctx.save();
      // Fade in/out over a particle's configured lifetime.
      const fade = cfg.duration > 0
        ? Math.min(1, p.age / 0.8, Math.max(0, (cfg.duration - p.age) / 1.2)) : 1;
      ctx.globalAlpha = cfg.opacity * p.life * fade
        * boundaryOpacity(H > 0 ? p.y / H : 1, cfg);
      // Snow needs contrast in light mode; white-on-white would vanish.
      ctx.fillStyle = spec.kind === "snow" && light ? "#7ea6c9" : p.c;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (spec.kind === "lanterns") {
        ctx.beginPath(); ctx.ellipse(0, 0, p.r * 0.75, p.r, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha *= 0.25;
        ctx.beginPath(); ctx.arc(0, 0, p.r * 2.1, 0, Math.PI * 2); ctx.fill();
      } else if (spec.kind === "leaves" || spec.kind === "petals") {
        ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      } else if (cfg.movement === "burst") {
        ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      } else {
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };
    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      if (spec.kind === "sun") { // subtle glow along the top edge only
        const g = ctx.createRadialGradient(W / 2, -regionH * 0.6, 0, W / 2, -regionH * 0.6, W * 0.7);
        g.addColorStop(0, light ? "rgba(246,196,83,0.28)" : "rgba(246,196,83,0.20)");
        g.addColorStop(1, "rgba(246,196,83,0)");
        ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, regionH); ctx.restore();
      }
      drawCrescent();
      parts.forEach(draw);
    };
    if (reduced || count === 0) { frame(); return; } // static decorative frame

    let raf = 0, running = false, last = performance.now();
    const tick = (now: number) => {
      if (!running) return;
      const dt = Math.min(50, now - last) / 16.7; // frame-rate independent
      last = now;
      parts = parts.map((p) => {
        const q = { ...p, age: p.age + dt / 60,
          x: p.x + (p.vx + Math.sin((p.y + p.rot * 40) / 34) * 0.35 * p.sway) * dt,
          y: p.y + p.vy * dt, rot: p.rot + p.vr * dt };
        const out = q.y > regionH + 4 || q.y < -24 || q.x < -24 || q.x > W + 24
          || (cfg.duration > 0 && q.age > cfg.duration);
        return out ? spawn() : q;
      });
      frame();
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running || !shouldAnimate({ enabled: true,
        documentHidden: document.hidden, reducedMotion: reduced })) return;
      running = true; last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const onVisibility = () => { if (document.hidden) stop(); else start(); };
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { resize(); if (!running) frame(); }, 150);
    };
    const ro = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(onResize) : null;
    ro?.observe(wrap);
    document.addEventListener("visibilitychange", onVisibility);
    if (!ro) window.addEventListener("resize", onResize);
    start();
    return () => {
      stop();
      clearTimeout(resizeTimer);
      ro?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      ctx.clearRect(0, 0, W, H);
    };
    // specKey captures kind/colors/config; light re-renders snow contrast.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specKey, density, light]);

  // Hero-relative fade: clear to fadeStart, transparent by fadeEnd,
  // invisible for the final stretch of the hero — no visible line.
  const mask =
    `linear-gradient(to bottom, black ${spec.config.fadeStart * 100}%, transparent ${spec.config.fadeEnd * 100}%)`;
  return (
    <div ref={wrapRef} aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <canvas ref={ref} aria-hidden="true"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
        className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
