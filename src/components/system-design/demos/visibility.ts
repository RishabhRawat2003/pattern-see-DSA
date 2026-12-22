"use client";

import { createContext, useContext } from "react";

/** False while the demo is scrolled off screen, so its animation loop can stop. */
export const DemoVisibleContext = createContext(true);

export function useDemoVisible() {
  return useContext(DemoVisibleContext);
}
