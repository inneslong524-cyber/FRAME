"use client";

import { motion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";

export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const mv = useSpring(value, { stiffness: 300, damping: 30 });
  const display = useTransform(mv, (v) => Math.round(v).toLocaleString("en-US"));
  useEffect(() => {
    mv.set(value);
  }, [mv, value]);
  return <motion.span className={className}>{display}</motion.span>;
}
