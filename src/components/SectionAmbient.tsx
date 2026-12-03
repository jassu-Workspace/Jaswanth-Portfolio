"use client";
import { useEffect, useRef } from "react";

export default function SectionAmbient() {
  const ref = useRef<HTMLDivElement>(null);

  // Off-screen sections pause their ambient animations.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => el.classList.toggle("is-paused", !entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="section-ambient" aria-hidden="true">
      <div className="section-ambient-grid" />
      <div className="section-ambient-glow section-ambient-glow-a" />
      <div className="section-ambient-glow section-ambient-glow-b" />
      <div className="section-ambient-points" />
    </div>
  );
}
