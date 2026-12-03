"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

import { useSafeMotion } from "@/hooks/use-safe-motion";
import { motionTokens, springs } from "@/lib/motion-tokens";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  as?: "div" | "li";
}

export function Reveal({
  children,
  className,
  delay = 0,
  distance = motionTokens.distance.md,
  as = "div",
}: RevealProps) {
  const { monte, initial, animate } = useSafeMotion(distance);

  if (!monte) {
    return as === "li" ? (
      <li className={className}>{children}</li>
    ) : (
      <div className={className}>{children}</div>
    );
  }

  const commun = { className, initial, animate, transition: { ...springs.gentle, delay } };

  return as === "li" ? (
    <motion.li {...commun}>{children}</motion.li>
  ) : (
    <motion.div {...commun}>{children}</motion.div>
  );
}
