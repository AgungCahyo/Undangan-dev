"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { SectionHeader } from "@/src/components/ui/SectionHeader";
import { Ornament } from "@/src/components/ui/Ornament";
import { CornerFrame } from "@/src/components/ui/CornerFrame";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import type { CoupleLayoutVariant, MediaStyleData } from "@/src/modules/invitations/schema";

function PersonBlock({
  role,
  name,
  fullName,
  parents,
  parentLabel,
  photo,
  mediaStyle,
  socialLinks,
  align,
  delay,
  offsetClass,
  horizontalEditorial = false,
  isEditorMode = false,
}: {
  role: string;
  name: string;
  fullName: string;
  parents: string[];
  parentLabel: string;
  photo: string;
  mediaStyle?: MediaStyleData;
  socialLinks?: { instagram?: string };
  align: "left" | "right" | "center";
  delay: number;
  offsetClass: string;
  horizontalEditorial?: boolean;
  isEditorMode?: boolean;
}) {
  const isLeft = align === "left";
  const isCenter = align === "center";
  const mediaCss = buildMediaStyleCss(mediaStyle);
  const photoSrc = photo?.trim() || "";
  const blurUrl = photoSrc ? getBlurDataURL(photoSrc) : undefined;
  const displayName = name.trim() || role;

  const photoFrame = (
    <div
      className={`relative w-full ${
        horizontalEditorial ? "max-w-[240px]" : "max-w-[260px] md:max-w-[300px] mb-10 md:mb-12"
      } ${mediaCss.hasAspectOverride ? "" : "aspect-[3/4]"} p-2.5 shrink-0`}
      style={
        mediaCss.hasAspectOverride
          ? { aspectRatio: mediaCss.containerStyle.aspectRatio }
          : undefined
      }
    >
      <span
        className="absolute inset-0 border border-[var(--accent-muted)]"
        aria-hidden="true"
      />
      <CornerFrame
        className="text-[var(--accent-muted)]"
        insetClassName="inset-0"
        markClassName="w-4 h-4 md:w-5 md:h-5"
      />
      <div
        className="relative w-full h-full overflow-hidden bg-[var(--muted)]"
        style={{
          ...mediaCss.containerStyle,
          aspectRatio: undefined,
        }}
      >
        {photoSrc ? (
          <Image
            src={photoSrc}
            alt={displayName}
            fill
            className="object-contain object-bottom grayscale-[15%] contrast-[1.03]"
            style={mediaCss.imgStyle}
            sizes="(max-width: 768px) 260px, 300px"
            placeholder={blurUrl ? "blur" : "empty"}
            blurDataURL={blurUrl}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center">
            <span className="font-body text-xs text-[var(--text-tertiary)]">
              Foto belum diunggah
            </span>
          </div>
        )}
      </div>
    </div>
  );

  const textBlock = (
    <div className={horizontalEditorial ? "flex-1 min-w-0" : "contents"}>
      <p className="eyebrow mb-5">{role}</p>

      {/* Name, with a soft oversized initial watermark behind it */}
      <div className="relative">
        <span
          className={`pointer-events-none select-none absolute -z-10 top-1/2 -translate-y-1/2 font-maellen text-[6.5rem] md:text-[8.5rem] leading-none text-[var(--accent-muted)] opacity-[0.18] ${
            isLeft ? "-right-2 md:-right-6" : isCenter ? "left-1/2 -translate-x-1/2" : "-left-2 md:-left-6"
          }`}
          aria-hidden="true"
        >
          {displayName.charAt(0)}
        </span>
        <h2 className="font-maellen text-[clamp(2.5rem,6vw,4rem)] leading-none tracking-normal mb-1 text-[var(--text-primary)]">
          {displayName}
        </h2>
      </div>
      {fullName && (
        <p className="text-[var(--text-tertiary)] text-sm font-body mb-8">
          {fullName}
        </p>
      )}

      {parents.length > 0 && (
        <div className="space-y-1.5 mb-8">
          <p className="eyebrow mb-3">{parentLabel}</p>
          {parents.map((parent) => (
            <p
              key={parent}
              className="text-[var(--text-secondary)] text-sm font-body leading-relaxed"
            >
              {parent}
            </p>
          ))}
        </div>
      )}

      {socialLinks?.instagram && (
        <a
          href={socialLinks.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center justify-center px-2 text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-colors text-[11px] tracking-[0.18em] uppercase font-body"
          aria-label={`Instagram ${name}`}
        >
          Instagram
        </a>
      )}
    </div>
  );

  return (
    <motion.article
      initial={isEditorMode ? false : "hidden"}
      whileInView="visible"
      viewport={viewportOnce}
      variants={fadeUp}
      transition={{ ...easeOut, delay: isEditorMode ? 0 : delay }}
      className={`relative flex ${
        horizontalEditorial
          ? "flex-col sm:flex-row items-center sm:items-start gap-8 text-center sm:text-left border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 md:p-8"
          : `flex-col ${offsetClass} ${
              isCenter
                ? "items-center text-center"
                : isLeft
                  ? "items-center md:items-end md:text-right text-center"
                  : "items-center md:items-start md:text-left text-center"
            }`
      }`}
    >
      {photoFrame}
      {textBlock}
    </motion.article>
  );
}

export interface CouplePersonProp {
  roleLabel?: string;
  parentLabel?: string;
  name: string;
  fullName: string;
  parents: string[];
  photo: string;
  mediaStyle?: MediaStyleData;
  socialLinks?: { instagram?: string };
}

export interface CoupleProps {
  sectionLabel?: string;
  layoutVariant?: CoupleLayoutVariant;
  bride?: CouplePersonProp;
  groom?: CouplePersonProp;
}

export function Couple({
  sectionLabel = "Pasangan",
  layoutVariant,
  bride: brideProp,
  groom: groomProp,
}: CoupleProps = {}) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const bride = brideProp ?? invitation.couple.bride;
  const groom = groomProp ?? invitation.couple.groom;

  return (
    <section
      id="couple"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-primary)] overflow-x-clip"
    >
      <div className="section-inner">
        <SectionHeader label={sectionLabel} />

        {layoutVariant === "portrait" ? (
          <div className="max-w-xl mx-auto flex flex-col items-center gap-12">
            <PersonBlock
              role={brideProp?.roleLabel ?? "Mempelai Wanita"}
              name={bride.name}
              fullName={bride.fullName}
              parents={bride.parents}
              photo={bride.photo}
              mediaStyle={brideProp?.mediaStyle}
              socialLinks={bride.socialLinks}
              parentLabel={brideProp?.parentLabel ?? "Putri dari"}
              align="center"
              delay={0}
              offsetClass=""
              isEditorMode={isEditorMode}
            />
            <div className="flex items-center gap-4" aria-hidden="true">
              <span className="w-14 h-px bg-[var(--border)]" />
              <span className="font-calligraphy text-5xl text-[var(--accent)] leading-none">
                &amp;
              </span>
              <span className="w-14 h-px bg-[var(--border)]" />
            </div>
            <PersonBlock
              role={groomProp?.roleLabel ?? "Mempelai Pria"}
              name={groom.name}
              fullName={groom.fullName}
              parents={groom.parents}
              photo={groom.photo}
              mediaStyle={groomProp?.mediaStyle}
              socialLinks={groom.socialLinks}
              parentLabel={groomProp?.parentLabel ?? "Putra dari"}
              align="center"
              delay={0.1}
              offsetClass=""
              isEditorMode={isEditorMode}
            />
          </div>
        ) : layoutVariant === "editorial" ? (
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
            <PersonBlock
              role={brideProp?.roleLabel ?? "Mempelai Wanita"}
              name={bride.name}
              fullName={bride.fullName}
              parents={bride.parents}
              photo={bride.photo}
              mediaStyle={brideProp?.mediaStyle}
              socialLinks={bride.socialLinks}
              parentLabel={brideProp?.parentLabel ?? "Putri dari"}
              align="right"
              delay={0}
              offsetClass=""
              horizontalEditorial
              isEditorMode={isEditorMode}
            />
            <PersonBlock
              role={groomProp?.roleLabel ?? "Mempelai Pria"}
              name={groom.name}
              fullName={groom.fullName}
              parents={groom.parents}
              photo={groom.photo}
              mediaStyle={groomProp?.mediaStyle}
              socialLinks={groom.socialLinks}
              parentLabel={groomProp?.parentLabel ?? "Putra dari"}
              align="right"
              delay={0.1}
              offsetClass=""
              horizontalEditorial
              isEditorMode={isEditorMode}
            />
          </div>
        ) : (
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] md:items-center gap-16 md:gap-6 lg:gap-10">
              <PersonBlock
                role={brideProp?.roleLabel ?? "Mempelai Wanita"}
                name={bride.name}
                fullName={bride.fullName}
                parents={bride.parents}
                photo={bride.photo}
                mediaStyle={brideProp?.mediaStyle}
                socialLinks={bride.socialLinks}
                parentLabel={brideProp?.parentLabel ?? "Putri dari"}
                align="left"
                delay={0}
                offsetClass="md:-mt-6 lg:-mt-10"
                isEditorMode={isEditorMode}
              />

              <div
                className="hidden md:flex flex-col items-center px-2"
                aria-hidden="true"
              >
                <span className="w-px h-16 bg-[var(--border)] mb-6" />
                <Ornament className="mb-2 w-3 h-3" />
                <span className="font-calligraphy text-5xl lg:text-6xl text-[var(--accent)] leading-none">
                  &amp;
                </span>
                <Ornament className="mt-2 w-3 h-3" />
                <span className="w-px h-16 bg-[var(--border)] mt-6" />
              </div>

              <PersonBlock
                role={groomProp?.roleLabel ?? "Mempelai Pria"}
                name={groom.name}
                fullName={groom.fullName}
                parents={groom.parents}
                photo={groom.photo}
                mediaStyle={groomProp?.mediaStyle}
                socialLinks={groom.socialLinks}
                parentLabel={groomProp?.parentLabel ?? "Putra dari"}
                align="right"
                delay={0.12}
                offsetClass="md:mt-10 lg:mt-16"
                isEditorMode={isEditorMode}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}