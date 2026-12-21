"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { SectionHeader } from "@/src/components/ui/SectionHeader";
import { Couple, type CoupleProps } from "@/src/components/Couple";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import type { TemplateArchetype } from "../types";

function useResolvedCouple(props: CoupleProps) {
  const bride = props.bride ?? invitation.couple.bride;
  const groom = props.groom ?? invitation.couple.groom;
  return {
    sectionLabel: props.sectionLabel ?? "Couple",
    layoutVariant: props.layoutVariant,
    bride: {
      roleLabel: props.bride?.roleLabel ?? "Mempelai Wanita",
      parentLabel: props.bride?.parentLabel ?? "Putri dari",
      mediaStyle: props.bride?.mediaStyle,
      ...bride,
    },
    groom: {
      roleLabel: props.groom?.roleLabel ?? "Mempelai Pria",
      parentLabel: props.groom?.parentLabel ?? "Putra dari",
      mediaStyle: props.groom?.mediaStyle,
      ...groom,
    },
  };
}

function CoupleSocialLink({
  href,
  name,
  className = "",
}: {
  href?: string;
  name: string;
  className?: string;
}) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Instagram ${name}`}
      className={`text-[11px] uppercase tracking-[0.2em] text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-colors ${className}`}
    >
      Instagram
    </a>
  );
}

function BotanicalCouple(props: CoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const gridClass =
    layoutVariant === "portrait"
      ? "grid grid-cols-1 gap-12 max-w-md mx-auto"
      : layoutVariant === "editorial"
        ? "grid grid-cols-1 lg:grid-cols-2 gap-10 max-w-5xl mx-auto"
        : "grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16 max-w-4xl mx-auto";

  return (
    <section id="couple" className="section bg-[var(--bg-primary)]">
      <div className="section-inner">
        <div className="text-center mb-12 md:mb-16 space-y-2">
          <p className="eyebrow">{sectionLabel}</p>
          <span
            data-kn-role="botanical-leaf-dot"
            aria-hidden="true"
            className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--accent)]"
          />
        </div>

        <div data-kn-role="botanical-couple-grid" className={gridClass}>
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            const isEditorial = layoutVariant === "editorial";
            return (
              <motion.article
                key={person.name}
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: idx * 0.1 }}
                className={
                  isEditorial
                    ? "flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6"
                    : "flex flex-col items-center text-center space-y-5"
                }
              >
                <div
                  data-kn-role="botanical-arch"
                  className={`w-full ${isEditorial ? "max-w-[200px] shrink-0" : "max-w-[270px]"} ${
                    mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
                  }`}
                  style={
                    mediaCss.hasAspectOverride
                      ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
                      : undefined
                  }
                >
                  <div
                    data-kn-role="botanical-arch-inner"
                    className="relative w-full h-full bg-[var(--muted)] overflow-hidden"
                    style={{
                      ...mediaCss.containerStyle,
                      aspectRatio: undefined,
                    }}
                  >
                    <Image
                      src={person.photo}
                      alt={person.name}
                      fill
                      className="object-cover object-top"
                      style={mediaCss.imgStyle}
                      sizes="270px"
                      placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                      blurDataURL={getBlurDataURL(person.photo)}
                    />
                  </div>
                </div>
                <div className={isEditorial ? "space-y-3" : "contents"}>
                  <div className="space-y-2 pt-2">
                    <p className="eyebrow">{person.roleLabel}</p>
                    <h2 className="font-display text-3xl md:text-4xl text-[var(--text-primary)] leading-tight">
                      {person.name}
                    </h2>
                    <p className="text-xs text-[var(--text-tertiary)] italic">{person.fullName}</p>
                  </div>
                  <div className="space-y-1 text-sm text-[var(--text-secondary)]">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--text-tertiary)]">
                      {person.parentLabel}
                    </p>
                    {person.parents.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                  <CoupleSocialLink href={person.socialLinks?.instagram} name={person.name} />
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ModernCouple(props: CoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const gridClass =
    layoutVariant === "portrait"
      ? "grid grid-cols-1 gap-8 max-w-xl mx-auto"
      : "grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14";

  return (
    <section id="couple" className="section bg-[var(--bg-primary)]">
      <div className="section-inner">
        <div className="flex items-end justify-between border-b border-[var(--border)] pb-4 mb-10 md:mb-14">
          <p className="eyebrow">{sectionLabel}</p>
          <span
            data-kn-role="modern-index"
            className="text-xs text-[var(--text-tertiary)] tabular-nums"
          >
            01 — 02
          </span>
        </div>

        <div data-kn-role="modern-couple-grid" className={gridClass}>
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            const isSideBySide = layoutVariant === "side-by-side";
            return (
              <motion.article
                key={person.name}
                data-kn-role="modern-card"
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className={
                  isSideBySide
                    ? "flex flex-col items-center text-center gap-5"
                    : "grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-6 items-start text-left"
                }
              >
                <div
                  className={`relative ${
                    mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
                  } w-full ${isSideBySide ? "max-w-[260px]" : "max-w-[200px]"} bg-[var(--muted)] overflow-hidden`}
                  style={mediaCss.containerStyle}
                >
                  <Image
                    src={person.photo}
                    alt={person.name}
                    fill
                    className="object-cover object-top"
                    style={mediaCss.imgStyle}
                    sizes="200px"
                    placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                    blurDataURL={getBlurDataURL(person.photo)}
                  />
                </div>
                <div className="space-y-4 w-full">
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                    <span className="eyebrow">{person.roleLabel}</span>
                    <span
                      data-kn-role="modern-index"
                      className="text-xs text-[var(--text-tertiary)]"
                    >
                      0{idx + 1}
                    </span>
                  </div>
                  <div>
                    <h2 className="font-display text-2xl lg:text-3xl text-[var(--text-primary)] leading-tight">
                      {person.name}
                    </h2>
                    <p className="text-xs text-[var(--text-tertiary)] mt-1">{person.fullName}</p>
                  </div>
                  <div className="space-y-1 text-sm text-[var(--text-secondary)]">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
                      {person.parentLabel}
                    </p>
                    {person.parents.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                  <CoupleSocialLink href={person.socialLinks?.instagram} name={person.name} />
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function RomanticCouple(props: CoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const gridClass =
    layoutVariant === "portrait"
      ? "grid grid-cols-1 gap-12 max-w-md mx-auto"
      : layoutVariant === "editorial"
        ? "grid grid-cols-1 lg:grid-cols-2 gap-10 max-w-5xl mx-auto"
        : "grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16 max-w-4xl mx-auto items-start";

  return (
    <section id="couple" className="section bg-[var(--bg-primary)]">
      <div className="section-inner">
        <SectionHeader label={sectionLabel} />

        <div data-kn-role="romantic-couple-grid" className={gridClass}>
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            const isEditorial = layoutVariant === "editorial";
            return (
              <motion.article
                key={person.name}
                data-kn-role={idx === 1 && !layoutVariant ? "romantic-couple-stagger" : undefined}
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: idx * 0.12 }}
                className={
                  isEditorial
                    ? "grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-5 items-center"
                    : `space-y-6 ${idx === 1 && !layoutVariant ? "md:mt-14" : ""}`
                }
              >
                <div
                  data-kn-role="romantic-frame"
                  className={`relative ${
                    mediaCss.hasAspectOverride ? "" : "aspect-[4/5]"
                  } w-full ${isEditorial ? "max-w-[200px]" : "max-w-[320px]"} mx-auto`}
                  style={
                    mediaCss.hasAspectOverride
                      ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
                      : undefined
                  }
                >
                  <div
                    className="relative w-full h-full overflow-hidden rounded-[6px] bg-[var(--muted)]"
                    style={{
                      ...mediaCss.containerStyle,
                      aspectRatio: undefined,
                    }}
                  >
                    <Image
                      src={person.photo}
                      alt={person.name}
                      fill
                      className="object-cover object-top"
                      style={mediaCss.imgStyle}
                      sizes="320px"
                      placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                      blurDataURL={getBlurDataURL(person.photo)}
                    />
                  </div>
                </div>
                <div
                  data-kn-role="romantic-offset-panel"
                  className="p-6 max-w-[340px] w-full mx-auto text-center space-y-2.5"
                >
                  <p className="eyebrow">{person.roleLabel}</p>
                  <h2 className="font-display italic text-3xl text-[var(--text-primary)] leading-tight">
                    {person.name}
                  </h2>
                  <p className="text-xs text-[var(--text-tertiary)]">{person.fullName}</p>
                  <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1 text-sm text-[var(--text-secondary)]">
                    <p className="text-[11px] italic text-[var(--text-tertiary)]">
                      {person.parentLabel}
                    </p>
                    {person.parents.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                  <div className="pt-1">
                    <CoupleSocialLink href={person.socialLinks?.instagram} name={person.name} />
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function GalaCouple(props: CoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const gridClass =
    layoutVariant === "portrait"
      ? "grid grid-cols-1 gap-8 max-w-xl mx-auto"
      : "grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto";

  return (
    <section id="couple" className="section bg-[var(--bg-primary)]">
      <div className="section-inner">
        <div className="text-center mb-12 md:mb-16 space-y-3">
          <p className="eyebrow">{sectionLabel}</p>
          <span className="block w-16 h-px bg-[var(--accent)] mx-auto" aria-hidden="true" />
        </div>

        <div data-kn-role="gala-couple-grid" className={gridClass}>
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            const isSideBySide = layoutVariant === "side-by-side";
            return (
              <motion.article
                key={person.name}
                data-kn-role="gala-card"
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ duration: 0.65, delay: idx * 0.1 }}
                className={
                  isSideBySide
                    ? "flex flex-col"
                    : "grid grid-cols-1 sm:grid-cols-[44%_56%]"
                }
              >
                <div
                  className={`relative ${
                    isSideBySide ? "aspect-[4/5]" : "min-h-[280px]"
                  } bg-[var(--muted)] overflow-hidden`}
                  style={mediaCss.containerStyle}
                >
                  <Image
                    src={person.photo}
                    alt={person.name}
                    fill
                    className="object-cover object-top"
                    style={mediaCss.imgStyle}
                    sizes="280px"
                    placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                    blurDataURL={getBlurDataURL(person.photo)}
                  />
                </div>
                <div
                  className={`p-6 md:p-7 flex flex-col justify-between ${
                    isSideBySide ? "text-center" : "text-left"
                  } space-y-5`}
                >
                  <div className="space-y-2">
                    <p className="eyebrow">{person.roleLabel}</p>
                    <h2 className="font-display text-2xl text-[var(--text-primary)] leading-snug">
                      {person.name}
                    </h2>
                    <p className="text-xs text-[var(--text-tertiary)]">{person.fullName}</p>
                  </div>
                  <div className="border-t border-[var(--border)] pt-4 space-y-1 text-sm text-[var(--text-secondary)]">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-tertiary)]">
                      {person.parentLabel}
                    </p>
                    {person.parents.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                  <CoupleSocialLink href={person.socialLinks?.instagram} name={person.name} />
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function LuxuryCouple(props: CoupleProps) {
  const { sectionLabel, layoutVariant, bride, groom } = useResolvedCouple(props);
  const isPortrait = layoutVariant === "portrait";
  const isEditorial = layoutVariant === "editorial";

  return (
    <section id="couple" className="section bg-[var(--bg-primary)]">
      <div className="section-inner">
        <div className="text-center mb-12 md:mb-16 space-y-3">
          <p className="eyebrow">{sectionLabel}</p>
          <span className="block w-24 section-divider mx-auto" aria-hidden="true" />
        </div>

        <div
          data-kn-role="luxury-couple-grid"
          className={
            isPortrait
              ? "grid grid-cols-1 gap-10 max-w-lg mx-auto"
              : isEditorial
                ? "grid grid-cols-1 lg:grid-cols-2 gap-10 max-w-5xl mx-auto"
                : "grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-12 lg:gap-10 items-center max-w-5xl mx-auto"
          }
        >
          {[bride, groom].map((person, idx) => {
            const mediaCss = buildMediaStyleCss(person.mediaStyle);
            return (
              <motion.article
                key={person.name}
                initial="hidden"
                whileInView="visible"
                viewport={viewportOnce}
                variants={fadeUp}
                transition={{ ...easeOut, delay: idx * 0.14 }}
                className={
                  isEditorial
                    ? "flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left"
                    : `flex flex-col items-center text-center space-y-6 ${
                        idx === 1 && !isPortrait ? "md:col-start-3" : ""
                      }`
                }
              >
                <div
                  data-kn-role="luxury-double-frame"
                  className={`w-full ${isEditorial ? "max-w-[200px] shrink-0" : "max-w-[270px]"} ${
                    mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"
                  }`}
                  style={
                    mediaCss.hasAspectOverride
                      ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
                      : undefined
                  }
                >
                  <div
                    data-kn-role="luxury-double-inner"
                    className="relative w-full h-full bg-[var(--muted)] overflow-hidden"
                    style={{
                      ...mediaCss.containerStyle,
                      aspectRatio: undefined,
                    }}
                  >
                    <Image
                      src={person.photo}
                      alt={person.name}
                      fill
                      className="object-cover object-top"
                      style={mediaCss.imgStyle}
                      sizes="270px"
                      placeholder={getBlurDataURL(person.photo) ? "blur" : "empty"}
                      blurDataURL={getBlurDataURL(person.photo)}
                    />
                  </div>
                </div>
                <div className={isEditorial ? "space-y-3" : "contents"}>
                  <div className="space-y-2">
                    <p className="eyebrow">{person.roleLabel}</p>
                    <h2 className="font-display text-3xl md:text-4xl text-[var(--text-primary)] leading-tight">
                      {person.name}
                    </h2>
                    <p className="text-sm italic text-[var(--text-tertiary)]">{person.fullName}</p>
                  </div>
                  <div className="space-y-1 text-base text-[var(--text-secondary)]">
                    <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--text-tertiary)]">
                      {person.parentLabel}
                    </p>
                    {person.parents.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                  <CoupleSocialLink href={person.socialLinks?.instagram} name={person.name} />
                </div>
              </motion.article>
            );
          })}

          {!isPortrait && !isEditorial && (
            <div
              className="hidden md:flex md:col-start-2 md:row-start-1 flex-col items-center gap-4 px-2"
              aria-hidden="true"
            >
              <span className="w-px h-20 bg-[var(--accent)]/40" />
              <span
                data-kn-role="luxury-crest"
                className="w-12 h-12 rounded-full flex items-center justify-center font-display text-2xl text-[var(--accent)]"
              >
                &amp;
              </span>
              <span className="w-px h-20 bg-[var(--accent)]/40" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function createTemplateCoupleComponent(variant: TemplateArchetype) {
  if (variant === "editorial") return Couple;
  if (variant === "botanical") return BotanicalCouple;
  if (variant === "modern") return ModernCouple;
  if (variant === "romantic") return RomanticCouple;
  if (variant === "gala") return GalaCouple;
  return LuxuryCouple;
}
