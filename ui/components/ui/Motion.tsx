"use client";

import { motion, type MotionProps } from 'framer-motion';
import { ComponentProps } from 'react';

/**
 * A neon button component with subtle scale and glow effects on
 * hover/focus.  Accepts all native button props.  Use this in place
 * of a regular button to add micro‑interaction polish.
 */
export function NeonButton(
  props: ComponentProps<'button'> & MotionProps
): JSX.Element {
  const { children, className = '', ...rest } = props;
  return (
    <motion.button
      whileHover={{ scale: 1.05, boxShadow: '0 0 8px rgba(99,102,241,0.7)' }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className={`relative transition-colors focus:outline-none ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

/**
 * GlitchText component displays animated glitchy characters to indicate
 * a loading or working state.  The animation respects reduced motion
 * preferences by disabling when reduced motion is preferred.
 */
import { useReducedMotion } from 'framer-motion';

export function GlitchText({ text }: { text: string }) {
  const reduce = useReducedMotion();
  if (reduce) {
    return <span className="font-mono text-indigo-400">{text}</span>;
  }
  return (
    <motion.span
      initial={{ opacity: 0.6 }}
      animate={{ opacity: [0.6, 1, 0.6], x: [0, -2, 2, 0] }}
      transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
      className="font-mono text-indigo-400"
    >
      {text}
    </motion.span>
  );
}