"use client";
import { useEffect } from "react";

// One listener for the page: project cards tilt, and call-to-action buttons lean, toward the cursor.
// Uses `rotate` and `translate`, so it never fights GSAP or hover styles on `transform`.
export default function PointerFx() {
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let active: HTMLElement | null = null;

    const reset = () => {
      active?.style.removeProperty("rotate");
      active?.style.removeProperty("translate");
      active = null;
    };
    const onMove = (event: PointerEvent) => {
      const hit = (event.target as Element).closest?.<HTMLElement>(".project-card.map-card-hover, .cta-primary, .cta-secondary") ?? null;
      // Very tall cards would swing too far, so only normal-sized ones tilt.
      const target = hit && hit.offsetHeight < 520 ? hit : null;
      if (target !== active) reset();
      if (!target) return;
      active = target;
      const box = target.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      if (target.classList.contains("project-card")) {
        const angle = Math.hypot(x, y) * 9;
        target.style.rotate = `${-y} ${x} 0 ${angle}deg`;
      } else {
        target.style.translate = `${x * 8}px ${y * 6}px`;
      }
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    return () => {
      reset();
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", reset);
    };
  }, []);

  return null;
}
