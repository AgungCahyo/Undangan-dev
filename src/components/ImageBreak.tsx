"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { easeOut, easeOutSlow, fadeUp, scaleIn, viewportOnce } from "@/src/lib/motion";

import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import type { MediaStyleData } from "@/src/modules/invitations/schema";

/**
 * Quiet full-bleed image between text-heavy sections.
 * Photo first, caption as a single line of type — no plate, no frame.
 */
export interface ImageBreakProps {
  image?: string;
  caption?: string;
  mediaStyle?: MediaStyleData;
}

export function ImageBreak({
  image = invitation.breather.image,
  caption = invitation.breather.caption,
  mediaStyle,
}: ImageBreakProps = {}) {
  if (!image) return null;

  const { imgStyle, containerStyle, hasAspectOverride } = buildMediaStyleCss(mediaStyle);

  return (
    <section className="bg-[var(--bg-primary)]">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={viewportOnce}
        variants={scaleIn}
        transition={easeOutSlow}
        style={containerStyle}
        className={`relative w-full overflow-hidden bg-[var(--bg-secondary)] ${
          hasAspectOverride
            ? "max-h-[85vh]"
            : "aspect-[4/5] sm:aspect-[16/10] md:aspect-[21/9] max-h-[70vh]"
        }`}
      >
        <Image
          src={image}
          alt={caption ?? ""}
          fill
          style={imgStyle}
          className="object-cover object-top"
          sizes="100vw"
          placeholder={getBlurDataURL(image) ? "blur" : "empty"}
          blurDataURL={getBlurDataURL(image)}
        />
      </motion.div>

      {caption && (
        <motion.p
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          variants={fadeUp}
          transition={{ ...easeOut, delay: 0.08 }}
          className="text-center font-display italic text-base md:text-xl text-[var(--text-secondary)] leading-relaxed max-w-lg mx-auto px-6 py-10 md:py-14"
        >
          {caption}
        </motion.p>
      )}
    </section>
  );
}
