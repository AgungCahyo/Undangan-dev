"use client";

import { motion } from "motion/react";
import { invitation } from "@/src/data/invitation";
import { SectionBackdrop } from "@/src/components/ui/SectionBackdrop";
import { Flourish } from "@/src/components/ui/Flourish";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";

import type { MediaStyleData } from "@/src/modules/invitations/schema";

export interface QuoteProps {
  text?: string;
  translation?: string;
  reference?: string;
  dir?: "rtl" | "ltr";
  lang?: string;
  backdropImage?: string;
  backdropPosition?: string;
  backdropStyle?: MediaStyleData;
}

export function Quote({
  text = invitation.quote.quranic,
  translation = invitation.quote.quranicTranslation,
  reference = invitation.quote.quranicReference,
  dir = "rtl",
  lang = "ar",
  backdropImage = invitation.quoteImage.image,
  backdropPosition = "center 30%",
  backdropStyle,
}: QuoteProps = {}) {
  const hasContent = Boolean(text.trim() || translation.trim() || reference.trim());
  const backdropSrc = backdropImage?.trim() || "";

  return (
    <section className="relative section bg-[var(--bg-secondary)] overflow-hidden">
      {backdropSrc && (
        <SectionBackdrop
          src={backdropSrc}
          position={backdropPosition}
          mediaStyle={backdropStyle}
        />
      )}
      <div className="relative z-10 section-inner">
        <div className="max-w-[var(--prose-max)] mx-auto text-center py-6 md:py-10">
          {!hasContent ? (
            <p className="font-body text-sm text-[var(--text-tertiary)]">
              Kutipan atau ayat pernikahan belum ditambahkan.
            </p>
          ) : (
            <>
              {text && (
                <motion.blockquote
                  initial="hidden"
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={easeOut}
                  className="font-display text-[clamp(1.5rem,3.8vw,2.15rem)] text-[var(--text-primary)] leading-[2] text-balance"
                  dir={dir}
                  lang={lang}
                >
                  {text}
                </motion.blockquote>
              )}

              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: 0.1 }}
                className="flex justify-center my-10 md:my-14"
              >
                <Flourish className="text-[var(--accent)] opacity-70" />
              </motion.div>

              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: 0.16 }}
              >
                {translation && (
                  <p className="text-sm md:text-[0.95rem] text-[var(--text-secondary)] font-body italic leading-relaxed max-w-md mx-auto">
                    {translation}
                  </p>
                )}
                {reference && <p className="eyebrow mt-6">{reference}</p>}
              </motion.div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
