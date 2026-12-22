"use client";

import { LazyMotion } from "motion/react";
import type { ReactNode } from "react";

const loadFeatures = () => import("./motionFeatures").then((m) => m.default);

/**
 * Loads the animation engine after the page is interactive instead of up front.
 * Animated elements must come from "motion/react-m" and sit inside this provider.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <LazyMotion features={loadFeatures}>{children}</LazyMotion>;
}
