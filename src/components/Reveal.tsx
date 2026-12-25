"use client";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  revealDuration, REVEAL_ROOT_MARGIN, REVEAL_THRESHOLD, type RevealType,
} from "@/lib/reveal";

/**
 * Scroll-triggered reveal (homepage). Content renders visible by default
 * (no-JS / SSR safe); after mount it is armed (hidden) in a layout effect
 * before paint, then IntersectionObserver reveals it once (default) when
 * ~15% enters the viewport. Reduced motion / no IO: stays visible.
 * Transform/opacity only; observer cleaned up on unmount.
 */
export default function Reveal({
  type = "rise", delay = 0, duration, once = true, className = "", children,
}: {
  type?: RevealType; delay?: number; duration?: number; once?: boolean;
  className?: string; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    setArmed(true);
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !armed) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setVisible(true);
            if (once) io.disconnect();
          } else if (!once) setVisible(false);
        }
      },
      { threshold: REVEAL_THRESHOLD, rootMargin: REVEAL_ROOT_MARGIN },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [armed, once]);

  return (
    <div
      ref={ref}
      className={`reveal reveal-${type}${armed ? " reveal-armed" : ""}${ready ? " reveal-ready" : ""}${visible ? " reveal-visible" : ""} ${className}`}
      style={{
        ["--reveal-delay" as string]: `${delay}ms`,
        ["--reveal-duration" as string]: `${revealDuration(type, duration)}ms`,
      }}
    >
      {children}
    </div>
  );
}
