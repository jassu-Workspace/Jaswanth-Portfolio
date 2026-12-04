"use client";

import { LayoutGroup, MotionConfig } from "framer-motion";

export default function MorphLayoutGroup({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id="name-morph-flow">{children}</LayoutGroup>
    </MotionConfig>
  );
}