"use client";
import React, { useEffect, useRef } from "react";
import type { EffectSpec } from "@/lib/regional/effects";

/* Reusable subtle seasonal effect layer (canvas particles): snowfall,
   fireworks/confetti, floating lanterns, leaves, petals, sparkle, sunshine.
   Used by the seasonal banner, the active-experience hero, and temporary
   previews. Pointer-events none; respects prefers-reduced-motion by
   rendering one static frame; cleans up its animation frame. */
export default function SeasonalEffects({ spec, density = 1, className = "" }:
  { spec: EffectSpec; density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const parent = canvas.parentElement;
    const W = () => parent?.clientWidth || canvas.clientWidth || 600;
    const H = () => parent?.clientHeight || canvas.clientHeight || 200;
    const resize = () => { canvas.width = W(); canvas.height = H(); };
    resize();
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const pick = () => spec.colors[Math.floor(Math.random() * spec.colors.length)];
    const count = Math.round((spec.kind === "lanterns" ? 14 : 55) * density);
    interface P { x: number; y: number; vx: number; vy: number; r: number;
      c: string; rot: number; vr: number; life: number }
    const spawn = (anywhere = false): P => {
      const base = { x: rand(0, canvas.width), rot: rand(0, Math.PI * 2),
        vr: rand(-0.02, 0.02), c: pick(), life: rand(0.6, 1) };
      switch (spec.kind) {
        case "snow": return { ...base, y: anywhere ? rand(0, canvas.height) : -6,
          vx: rand(-0.25, 0.25), vy: rand(0.35, 0.95), r: rand(1, 3) };
        case "lanterns": return { ...base, y: anywhere ? rand(0, canvas.height) : canvas.height + 14,
          vx: rand(-0.12, 0.12), vy: rand(-0.45, -0.2), r: rand(4, 8) };
        case "fireworks": case "festive": case "national":
          return { ...base, y: anywhere ? rand(0, canvas.height) : -8,
            vx: rand(-0.5, 0.5), vy: rand(0.7, 1.7), r: rand(2, 4.5) };
        case "leaves": case "petals":
          return { ...base, y: anywhere ? rand(0, canvas.height) : -8,
            vx: rand(-0.4, 0.4), vy: rand(0.4, 0.9), r: rand(3, 6) };
        default: return { ...base, y: rand(0, canvas.height),
          vx: rand(-0.1, 0.1), vy: rand(-0.15, 0.05), r: rand(1, 2.6) };
      }
    };
    let parts: P[] = Array.from({ length: count }, () => spawn(true));
    const draw = (p: P) => {
      ctx.save();
      ctx.globalAlpha = 0.75 * p.life;
      ctx.fillStyle = p.c;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (spec.kind === "lanterns") {
        ctx.beginPath(); ctx.ellipse(0, 0, p.r * 0.75, p.r, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.25 * p.life;
        ctx.beginPath(); ctx.arc(0, 0, p.r * 2.1, 0, Math.PI * 2); ctx.fill();
      } else if (spec.kind === "leaves" || spec.kind === "petals") {
        ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      } else if (spec.kind === "fireworks" || spec.kind === "festive" || spec.kind === "national") {
        ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      } else {
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };
    if (spec.kind === "lanterns") { // crescent accent, top-right
      ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = "#f6c453";
      const cx = canvas.width - 46, cy = 40;
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath(); ctx.arc(cx + 7, cy - 4, 13, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (reduced) { parts.forEach(draw); return; }
    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (spec.kind === "lanterns") {
        ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = "#f6c453";
        const cx = canvas.width - 46, cy = 40;
        ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath(); ctx.arc(cx + 7, cy - 4, 13, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      parts = parts.map((p) => {
        const q = { ...p, x: p.x + p.vx + Math.sin((p.y + p.rot * 40) / 34) * 0.35,
          y: p.y + p.vy, rot: p.rot + p.vr };
        const out = q.y > canvas.height + 16 || q.y < -20 || q.x < -20 || q.x > canvas.width + 20;
        return out ? spawn() : q;
      });
      parts.forEach(draw);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [spec, density]);

  return <canvas ref={ref} aria-hidden="true"
    className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
