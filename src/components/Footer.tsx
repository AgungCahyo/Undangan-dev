"use client";

import { motion } from "motion/react";
import { invitation } from "@/src/data/invitation";
import { Ornament } from "@/src/components/ui/Ornament";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";

export interface FooterProps {
  coupleLabel?: string;
  maker?: { name: string; url?: string } | null;
}

export function Footer({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: FooterProps = {}) {
  const year = new Date().getFullYear();
  const resolvedCoupleLabel = coupleLabel.trim() || "Undangan Pernikahan";

  return (
    <motion.footer
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
      variants={fadeUp}
      transition={easeOut}
      className="bg-[var(--bg-primary)] pt-8 pb-24 md:pt-10 md:pb-28"
    >
      <div className="section-inner">
        <div className="flex items-center justify-center gap-4 mb-6 md:mb-8">
          <span className="flex-1 max-w-[120px] md:max-w-[200px] h-px bg-[var(--border)]" />
          <Ornament />
          <span className="flex-1 max-w-[120px] md:max-w-[200px] h-px bg-[var(--border)]" />
        </div>
        <p className="text-center text-[var(--text-tertiary)] text-[11px] md:text-xs font-body tracking-[0.05em] leading-relaxed">
          &copy; {year} {resolvedCoupleLabel}. Hak cipta dilindungi.
        </p>
        {maker && (
          <p className="text-center text-[var(--text-tertiary)] text-[11px] md:text-xs font-body tracking-[0.05em] mt-2">
            Dibuat dengan{" "}
            <span aria-hidden="true">&#9825;</span> oleh{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors underline underline-offset-2 decoration-[var(--border)]"
              >
                {maker.name}
              </a>
            ) : (
              <span className="text-[var(--text-secondary)]">{maker.name}</span>
            )}
          </p>
        )}
      </div>
    </motion.footer>
  );
}