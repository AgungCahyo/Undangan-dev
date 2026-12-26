"use client";

import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";

export interface AtelierMaskFrameProps {
  children: ReactNode;
  maskShape?: "chamfer-oct" | "oval-medallion" | "tall-aperture" | "rect-passepartout";
  interactiveSheen?: boolean;
  disableMotion?: boolean;
  className?: string;
}

const CLIP_PATHS: Record<NonNullable<AtelierMaskFrameProps["maskShape"]>, string> = {
  "chamfer-oct":
    "polygon(14px 0%, calc(100% - 14px) 0%, 100% 14px, 100% calc(100% - 14px), calc(100% - 14px) 100%, 14px 100%, 0% calc(100% - 14px), 0% 14px)",
  "oval-medallion": "ellipse(48% 49% at 50% 50%)",
  "tall-aperture":
    "polygon(22px 0%, calc(100% - 22px) 0%, 100% 22px, 100% 100%, 0% 100%, 0% 22px)",
  "rect-passepartout": "inset(0px)",
};

/**
 * Architectural & editorial image masking frame.
 * Compares geometric letterpress chamfer clipping + optional understated satin highlight
 * (Aceternity SVGMaskEffect inspired) without dark SaaS spotlight tropes.
 */
export function AtelierMaskFrame({
  children,
  maskShape = "chamfer-oct",
  interactiveSheen = false,
  disableMotion = false,
  className = "",
}: AtelierMaskFrameProps) {
  const reduceMotion = useHydratedReducedMotion();
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);

  const allowInteractive = interactiveSheen && !disableMotion && !reduceMotion;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ clipPath: CLIP_PATHS[maskShape] }}
      onMouseMove={
        allowInteractive
          ? (e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setPointer({
                x: Math.round(e.clientX - rect.left),
                y: Math.round(e.clientY - rect.top),
              });
            }
          : undefined
      }
      onMouseLeave={allowInteractive ? () => setPointer(null) : undefined}
    >
      {children}
      {allowInteractive && pointer ? (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          animate={{
            background: `radial-gradient(220px circle at ${pointer.x}px ${pointer.y}px, rgba(246, 236, 214, 0.32), transparent 70%)`,
          }}
          transition={{ duration: 0.12, ease: "linear" }}
        />
      ) : null}
    </div>
  );
}
