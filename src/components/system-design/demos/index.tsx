"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { DemoVisibleContext } from "./visibility";

/*
 * Each week's demos live in their own module and load on demand, so a day
 * page only ships the demos for its own week instead of all eight weeks.
 * Server rendering is kept, so the first demo still appears in the HTML.
 */
type WeekDemo = ComponentType<{ sectionId: string }>;

const weeks: Record<number, WeekDemo> = {
  1: dynamic(() => import("./week1")),
  2: dynamic(() => import("./week2")),
  3: dynamic(() => import("./week3")),
  4: dynamic(() => import("./week4")),
  5: dynamic(() => import("./week5")),
  6: dynamic(() => import("./week6")),
  7: dynamic(() => import("./week7")),
  8: dynamic(() => import("./week8")),
};

export function SdSectionDemo({ week, sectionId }: { week: number; sectionId: string }) {
  const Week = weeks[week];
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return Week ? (
    <div ref={ref}>
      <DemoVisibleContext.Provider value={visible}>
        <Week sectionId={sectionId} />
      </DemoVisibleContext.Provider>
    </div>
  ) : null;
}
