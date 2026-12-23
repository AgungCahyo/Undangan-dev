"use client";

import { motion } from "motion/react";
import { groomFirstName, brideNickname } from "@/src/data/couple";
import { invitation } from "@/src/data/invitation";
import { CornerFrame } from "@/src/components/ui/CornerFrame";
import { easeOut, fadeUp, scaleIn, viewportOnce } from "@/src/lib/motion";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";

export interface ClosingProps {
  message?: string;
  signatureHeading?: string;
  eyebrow?: string;
  familyNote?: string;
  monogram?: string;
}

export function Closing({
  message = invitation.closing.message,
  signatureHeading = `${brideNickname} & ${groomFirstName}`,
  eyebrow = "Kami yang berbahagia",
  familyNote = "Beserta keluarga besar",
  monogram: monogramProp,
}: ClosingProps = {}) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const { couple } = invitation;
  const monogram =
    (monogramProp !== undefined
      ? monogramProp.trim()
      : `${couple.bride.name.charAt(10) || couple.bride.name.charAt(0)}${couple.groom.name.charAt(0)}`) || "♡";
  const displayHeading = signatureHeading.trim() || "Mempelai Berbahagia";

  return (
    <section
      id="closing"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-secondary)] min-h-[70vh] flex items-center relative py-20 md:py-28 overflow-hidden"
    >
      <CornerFrame
        className="text-[var(--accent-muted)] opacity-50"
        insetClassName="inset-5 md:inset-10"
      />
      <div className="section-inner w-full relative z-10">
        <div className="max-w-xl mx-auto text-center px-4 space-y-8 md:space-y-10">
          <motion.div
            initial={isEditorMode ? false : "hidden"}
            whileInView="visible"
            viewport={viewportOnce}
            variants={scaleIn}
            transition={easeOut}
            className="relative w-20 h-20 md:w-24 md:h-24 mx-auto flex items-center justify-center"
          >
            <span className="absolute inset-0 rounded-full border border-[var(--accent)]/35" />
            <span className="absolute inset-[5px] rounded-full border border-[var(--border)]" />
            <span className="font-maellen text-2xl md:text-3xl text-[var(--accent)] leading-none select-none">
              {monogram}
            </span>
          </motion.div>

          {message && (
            <motion.p
              initial={isEditorMode ? false : "hidden"}
              whileInView="visible"
              viewport={viewportOnce}
              variants={fadeUp}
              transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.12 }}
              className="font-body text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-md mx-auto"
            >
              {message}
            </motion.p>
          )}

          <motion.div
            initial={isEditorMode ? false : "hidden"}
            whileInView="visible"
            viewport={viewportOnce}
            variants={fadeUp}
            transition={{ ...easeOut, delay: isEditorMode ? 0 : 0.28 }}
            className="space-y-2 pt-2"
          >
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 className="font-maellen text-[clamp(2.5rem,7vw,4.25rem)] text-[var(--text-primary)] leading-tight">
              {displayHeading}
            </h2>
            {familyNote && (
              <p className="font-body text-xs text-[var(--text-tertiary)] tracking-wider">
                {familyNote}
              </p>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
