"use client";

import { motion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";

/** `roll` uses a softer spring so score totals visibly tick up instead of jumping. */
export function AnimatedNumber({ value, className, roll }: { value: number; className?: string; roll?: boolean }) {
  const mv = useSpring(value, roll ? { stiffness: 80, damping: 20 } : { stiffness: 300, damping: 30 });
  const display = useTransform(mv, (v) => Math.round(v).toLocaleString("en-US"));
  useEffect(() => {
    mv.set(value);
  }, [mv, value]);
  return <motion.span className={className}>{display}</motion.span>;
}
