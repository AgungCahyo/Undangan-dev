"use client";

import { motion } from "motion/react";
import { invitation } from "@/src/data/invitation";
import { Closing, type ClosingProps } from "@/src/components/Closing";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";
import type { TemplateArchetype } from "../types";

function useResolvedClosing(props: ClosingProps) {
  return {
    message: props.message ?? invitation.closing.message,
    signatureHeading: props.signatureHeading ?? invitation.closing.couple,
    eyebrow: props.eyebrow ?? "Kami yang berbahagia",
    familyNote: props.familyNote ?? "Beserta keluarga besar",
    monogram: props.monogram ?? "KN",
  };
}

function BotanicalClosing(props: ClosingProps) {
  const c = useResolvedClosing(props);
  return (
    <section id="closing" className="section bg-[var(--bg-secondary)]">
      <div className="section-inner max-w-lg text-center">
        <motion.div
          data-kn-role="botanical-arch"
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          variants={fadeUp}
          transition={easeOut}
          className="mx-auto"
        >
          <div
            data-kn-role="botanical-arch-inner"
            className="bg-[var(--bg-elevated)] px-8 py-14 space-y-6"
          >
            <span className="inline-flex w-16 h-16 rounded-full border border-[var(--accent)]/40 items-center justify-center font-display italic text-2xl text-[var(--accent)]">
              {c.monogram}
            </span>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{c.message}</p>
            <div className="space-y-1.5 pt-2">
              <p className="eyebrow">{c.eyebrow}</p>
              <h2 className="font-display text-4xl text-[var(--text-primary)]">{c.signatureHeading}</h2>
              {c.familyNote && (
                <p className="text-xs text-[var(--text-tertiary)] italic">{c.familyNote}</p>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function ModernClosing(props: ClosingProps) {
  const c = useResolvedClosing(props);
  return (
    <section id="closing" className="section bg-[var(--bg-secondary)]">
      <div className="section-inner max-w-5xl">
        <div className="border-t-2 border-[var(--text-primary)] pt-10 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-8 items-end">
          <div className="space-y-4 text-left max-w-xl">
            <p className="eyebrow">{c.eyebrow}</p>
            <p className="text-sm md:text-base text-[var(--text-secondary)] leading-relaxed">
              {c.message}
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-[var(--text-primary)] leading-tight pt-2">
              {c.signatureHeading}
            </h2>
            {c.familyNote && (
              <p className="text-xs text-[var(--text-tertiary)] uppercase tracking-[0.14em]">
                {c.familyNote}
              </p>
            )}
          </div>
          <span
            data-kn-role="modern-index"
            className="text-6xl font-medium text-[var(--text-primary)]/15 select-none leading-none"
          >
            {c.monogram}
          </span>
        </div>
      </div>
    </section>
  );
}

function RomanticClosing(props: ClosingProps) {
  const c = useResolvedClosing(props);
  return (
    <section id="closing" className="section bg-[var(--bg-secondary)]">
      <div className="section-inner max-w-xl">
        <motion.div
          data-kn-role="romantic-offset-panel"
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          variants={fadeUp}
          transition={easeOut}
          className="p-10 md:p-14 text-center space-y-6"
        >
          <p className="eyebrow">{c.eyebrow}</p>
          <p className="text-sm md:text-base text-[var(--text-secondary)] leading-relaxed">
            {c.message}
          </p>
          <div className="space-y-2 pt-2">
            <h2 className="font-display italic text-4xl md:text-5xl text-[var(--text-primary)]">
              {c.signatureHeading}
            </h2>
            <p className="text-xs tracking-[0.2em] uppercase text-[var(--accent)]">{c.monogram}</p>
            {c.familyNote && (
              <p className="text-xs text-[var(--text-tertiary)] italic">{c.familyNote}</p>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function GalaClosing(props: ClosingProps) {
  const c = useResolvedClosing(props);
  return (
    <section id="closing" data-kn-role="gala-closing" className="section">
      <div className="section-inner max-w-2xl text-center space-y-6">
        <span className="inline-block w-14 h-px bg-[var(--accent)]" aria-hidden="true" />
        <p className="text-xs uppercase tracking-[0.28em] opacity-80">{c.eyebrow}</p>
        <p className="text-sm md:text-base opacity-90 leading-relaxed max-w-lg mx-auto">
          {c.message}
        </p>
        <h2 className="font-display text-4xl md:text-5xl tracking-[0.06em] pt-2">
          {c.signatureHeading}
        </h2>
        <p className="text-xs tracking-[0.3em] uppercase opacity-75">
          {c.monogram} {c.familyNote ? `· ${c.familyNote}` : ""}
        </p>
      </div>
    </section>
  );
}

function LuxuryClosing(props: ClosingProps) {
  const c = useResolvedClosing(props);
  return (
    <section id="closing" className="section bg-[var(--bg-secondary)]">
      <div className="section-inner max-w-xl">
        <motion.div
          data-kn-role="luxury-double-frame"
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          variants={fadeUp}
          transition={easeOut}
        >
          <div
            data-kn-role="luxury-double-inner"
            className="px-8 py-14 md:px-12 md:py-16 text-center space-y-6"
          >
            <span
              data-kn-role="luxury-crest"
              className="w-20 h-20 rounded-full mx-auto flex items-center justify-center text-2xl text-[var(--accent)]"
            >
              {c.monogram}
            </span>
            <p className="text-base text-[var(--text-secondary)] leading-relaxed">{c.message}</p>
            <span className="block w-20 section-divider mx-auto" aria-hidden="true" />
            <div className="space-y-2">
              <p className="eyebrow">{c.eyebrow}</p>
              <h2 className="font-display text-4xl md:text-5xl text-[var(--text-primary)]">
                {c.signatureHeading}
              </h2>
              {c.familyNote && (
                <p className="text-sm italic text-[var(--text-tertiary)]">{c.familyNote}</p>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function createTemplateClosingComponent(variant: TemplateArchetype) {
  if (variant === "editorial") return Closing;
  if (variant === "botanical") return BotanicalClosing;
  if (variant === "modern") return ModernClosing;
  if (variant === "romantic") return RomanticClosing;
  if (variant === "gala") return GalaClosing;
  return LuxuryClosing;
}
