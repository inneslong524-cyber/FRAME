import type { Transition } from "framer-motion";

/** The house spring. Every interaction in Groovle uses this. */
export const spring: Transition = { type: "spring", stiffness: 300, damping: 30 };

/** Same spring, slightly heavier, critically damped — the "camera lens" pull-back. */
export const lensSpring: Transition = { type: "spring", stiffness: 300, damping: 30, mass: 0.85, restDelta: 0.0005 };
