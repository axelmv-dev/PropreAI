"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

import { motionConfig, motionTokens } from "@/lib/motion-tokens";

export function useSafeMotion(fullY: number = motionTokens.distance.md) {
  const reduce = useReducedMotion();
  const [monte, setMonte] = useState(false);

  useEffect(() => {
    setMonte(true);
  }, []);

  const actif = monte && !reduce && motionConfig.shouldAnimate();

  return {
    monte,
    initial: actif ? { opacity: 0, y: fullY } : { opacity: 1, y: 0 },
    animate: { opacity: 1, y: 0 },
  };
}
