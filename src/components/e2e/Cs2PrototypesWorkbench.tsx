"use client";

import { useState } from "react";
import Image from "next/image";
import { RotateCcw } from "lucide-react";
import {
  SIGNATURE_V2_ASSETS,
  SignatureV2EngravedCorners,
  SignatureV2EngravedDivider,
} from "@/src/templates/classic-signature-v2/components/SignatureV2Motifs";
import { GsapMonogramEngraving } from "@/src/templates/classic-signature-v2/components/primitives/GsapMonogramEngraving";
import { MotionMonogramComparison } from "@/src/templates/classic-signature-v2/components/primitives/MotionMonogramComparison";
import { CoutureSplitHeadline } from "@/src/templates/classic-signature-v2/components/primitives/CoutureSplitHeadline";
import { CoutureBlurFade } from "@/src/templates/classic-signature-v2/components/primitives/CoutureBlurFade";
import { AtelierMaskFrame } from "@/src/templates/classic-signature-v2/components/primitives/AtelierMaskFrame";
import {
  AnimateCopyBadgeButton,
  AnimatePlateButton,
} from "@/src/templates/classic-signature-v2/components/primitives/AnimatePlateButton";

interface Cs2PrototypesWorkbenchProps {
  view: "prototypes" | "cover-a" | "cover-b" | "cover-c";
}

export function Cs2PrototypesWorkbench({ view }: Cs2PrototypesWorkbenchProps) {
  const [replaySeed, setReplaySeed] = useState(0);
  const [copiedDemo, setCopiedDemo] = useState(false);

  if (view === "cover-a") {
    return (
      <div
        data-testid="proto-cover-a"
        className="min-h-screen w-full relative overflow-hidden flex flex-col justify-between px-4 py-5 sm:px-10 sm:py-8"
        style={{
          backgroundColor: "#f7f1e6",
          backgroundImage: `linear-gradient(180deg, rgba(247,241,230,0.92), rgba(242,234,218,0.88)), url(${SIGNATURE_V2_ASSETS.cottonVellum})`,
          backgroundSize: "cover, 480px 480px",
          color: "#151311",
        }}
      >
        <SignatureV2EngravedCorners tone="ink" insetClassName="inset-3 sm:inset-7" />

        {/* Outer hairline double frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 sm:inset-8 border border-[#151311]/15"
        />

        {/* Header Folio Strip */}
        <header className="relative z-10 max-w-5xl w-full mx-auto flex items-center justify-between text-[10px] sm:text-xs uppercase tracking-[0.26em] text-[#6d5939] pt-2 px-3">
          <span>DIRECTION A · MONOGRAM SEAL</span>
          <span className="tabular-nums">XIV · II · MMXXVII</span>
        </header>

        {/* Center Monogram Seal Stage */}
        <main className="relative z-10 my-auto max-w-4xl w-full mx-auto flex flex-col items-center text-center px-3 py-4 gap-3 sm:gap-5">
          <GsapMonogramEngraving
            key={`a-${replaySeed}`}
            monogram="N & D"
            brideHeading="Nadia"
            groomHeading="Dimas"
            size="xl"
            subtitle="ÉDITION MONOGRAMME"
          />

          <div className="space-y-2 max-w-xl">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.32em] text-[#7a613a]">
              THE WEDDING CELEBRATION OF
            </p>
            <CoutureSplitHeadline
              key={`ah-${replaySeed}`}
              as="h1"
              className="text-[2.1rem] sm:text-6xl leading-[1.02] tracking-[-0.02em] text-[#151311]"
              style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
            >
              Nadia Larasati <em className="italic font-normal text-[#8e6f3d]">&amp;</em> Dimas Pratama
            </CoutureSplitHeadline>
          </div>

          <SignatureV2EngravedDivider className="max-w-xs sm:max-w-sm" />

          {/* Restrained circular inset vignette portrait + formal guest slip */}
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-7 bg-[#fbf7ef]/85 border border-[#151311]/14 px-4 py-3 sm:px-6 sm:py-4">
            <AtelierMaskFrame
              maskShape="chamfer-oct"
              className="w-16 h-20 sm:w-20 sm:h-24 shrink-0 border border-[#9f7e48]/40"
            >
              <Image
                src="/assets/wedding/editorial-gold/couple.webp"
                alt="Potret Nadia dan Dimas"
                width={160}
                height={192}
                className="w-full h-full object-cover object-top"
              />
            </AtelierMaskFrame>
            <div className="text-center sm:text-left space-y-1">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#7a613a]">
                Kepada Yth. Bapak/Ibu/Saudara/i
              </p>
              <p
                className="text-lg sm:text-xl text-[#151311]"
                style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
              >
                Rendra Pratama &amp; Keluarga
              </p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#5e564d]">
                Jakarta · 14 Februari 2027
              </p>
            </div>
          </div>

          <div className="pt-1 flex flex-col items-center gap-2">
            <AnimatePlateButton
              label="Buka Undangan"
              monogram="N·D"
              variant="ink"
            />
          </div>
        </main>

        <footer className="relative z-10 max-w-5xl w-full mx-auto text-center text-[10px] uppercase tracking-[0.24em] text-[#6e6459] pb-1">
          Atelier Signature Stationery · Jakarta
        </footer>
      </div>
    );
  }

  if (view === "cover-b") {
    return (
      <div
        data-testid="proto-cover-b"
        className="min-h-screen w-full relative overflow-hidden flex flex-col justify-between"
        style={{
          backgroundColor: "#f7f1e6",
          backgroundImage: `linear-gradient(135deg, rgba(247,241,230,0.94), rgba(238,229,212,0.92)), url(${SIGNATURE_V2_ASSETS.cottonVellum})`,
          backgroundSize: "cover, 460px 460px",
          color: "#151311",
        }}
      >
        <div className="flex-1 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-[72px_1.08fr_0.92fr] items-stretch">
          {/* Left Ink Atelier Index Rail (desktop) / Top Ink Bar (mobile) */}
          <aside className="bg-[#151311] text-[#f5efe3] px-4 py-3 lg:py-8 flex lg:flex-col items-center justify-between border-b lg:border-b-0 lg:border-r border-[#9f7e48]/35">
            <span className="text-[10px] uppercase tracking-[0.28em] text-[#d2b47c] lg:[writing-mode:vertical-rl] lg:rotate-180">
              CLASSIC SIGNATURE · EDITION II
            </span>
            <span
              className="text-xl sm:text-2xl tracking-[0.14em] text-[#f5efe3]"
              style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
            >
              N·D
            </span>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#b9ab94] tabular-nums lg:[writing-mode:vertical-rl] lg:rotate-180">
              14·02·2027
            </span>
          </aside>

          {/* Center-Left Editorial Monogram + Typographic Block */}
          <div className="relative flex flex-col justify-between p-5 sm:p-10 lg:p-12 border-b lg:border-b-0 lg:border-r border-[#151311]/12">
            {/* Oversized Watermarked Architectural Initials */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute right-4 top-8 sm:top-12 text-[9rem] sm:text-[14rem] leading-none text-[#9f7e48]/[0.09] font-normal"
              style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
            >
              ND
            </div>

            <div className="relative z-10 flex items-center justify-between gap-4 border-b border-[#151311]/15 pb-3">
              <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.28em] text-[#7a613a]">
                THE WEDDING OF
              </span>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#5e564d]">
                COUTURE STATIONERY
              </span>
            </div>

            <div className="relative z-10 my-auto py-4 sm:py-8 space-y-4">
              <div className="flex items-center gap-4">
                <GsapMonogramEngraving
                  key={`b-${replaySeed}`}
                  monogram="N & D"
                  brideHeading="Nadia"
                  groomHeading="Dimas"
                  size="sm"
                />
                <div className="text-left space-y-0.5">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#7a613a]">
                    Monogram Seal No. 02
                  </p>
                  <p className="text-xs text-[#575048]">
                    Pendopo Rumah Kaca · Jakarta
                  </p>
                </div>
              </div>

              <CoutureSplitHeadline
                key={`bh-${replaySeed}`}
                as="h1"
                className="text-[2.25rem] sm:text-[3.75rem] lg:text-[4.25rem] leading-[0.98] tracking-[-0.025em] text-[#151311]"
                style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
              >
                Nadia
                <br />
                <span className="italic font-normal text-[#8e6f3d] text-[0.72em]">
                  &amp;
                </span>{" "}
                Dimas
              </CoutureSplitHeadline>

              <p
                className="text-xs sm:text-sm leading-relaxed text-[#4f4840] max-w-md"
                style={{ fontFamily: 'var(--font-source-serif), Georgia, serif' }}
              >
                Dengan memohon rahmat dan rida Tuhan Yang Maha Esa, kami mengundang Anda
                hadir pada perayaan ikrar suci kami.
              </p>

              <div className="border-l-2 border-[#9f7e48] pl-3.5 py-1 bg-[#fbf7ef]/60 max-w-sm">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#7a613a]">
                  Kepada Yth. Bapak/Ibu/Saudara/i
                </p>
                <p
                  className="text-base sm:text-lg text-[#151311]"
                  style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
                >
                  Rendra Pratama &amp; Keluarga
                </p>
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#151311]/15">
              <AnimatePlateButton
                label="Buka Undangan"
                monogram="N·D"
                variant="ink"
              />
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#6d6256]">
                Minggu, 14 Feb 2027
              </span>
            </div>
          </div>

          {/* Right Negative-Space Chamfered Atelier Portrait Plate */}
          <div className="relative flex flex-col justify-center items-center p-5 sm:p-10 bg-[#efe7d8]/65">
            <div className="w-full max-w-[240px] sm:max-w-[330px] relative">
              <AtelierMaskFrame
                maskShape="tall-aperture"
                interactiveSheen
                className="aspect-[3/4] w-full border border-[#151311]/20 shadow-[0_24px_48px_-28px_rgba(21,19,17,0.45)]"
              >
                <Image
                  src="/assets/wedding/editorial-gold/cover.webp"
                  alt="Nadia dan Dimas"
                  fill
                  className="object-cover object-top"
                  sizes="330px"
                />
              </AtelierMaskFrame>
              <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-[0.24em] text-[#6d5939]">
                <span>FIG. 01 · PORTRAIT</span>
                <span>DIRECTION B</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === "cover-c") {
    return (
      <div
        data-testid="proto-cover-c"
        className="min-h-screen w-full bg-[#151311] text-[#151311] flex items-center justify-center p-3 sm:p-8 lg:p-10"
      >
        <div
          className="relative max-w-4xl w-full p-5 sm:p-10 lg:p-12 shadow-[0_32px_70px_-25px_rgba(0,0,0,0.8)] border border-[#9f7e48]/40"
          style={{
            backgroundColor: "#faf4e8",
            backgroundImage: `linear-gradient(180deg, rgba(250,244,232,0.92), rgba(243,234,218,0.9)), url(${SIGNATURE_V2_ASSETS.cottonVellum})`,
            backgroundSize: "cover, 440px 440px",
          }}
        >
          <SignatureV2EngravedCorners tone="ink" insetClassName="inset-2.5 sm:inset-5" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 sm:inset-7 border border-[#151311]/15"
          />

          <div className="relative z-10 flex flex-col items-center text-center space-y-4 sm:space-y-5 py-2 sm:py-4">
            <p className="text-[10px] uppercase tracking-[0.34em] text-[#7a613a]">
              DIRECTION C · ENGRAVED INVITATION PLATE
            </p>

            <GsapMonogramEngraving
              key={`c-${replaySeed}`}
              monogram="N & D"
              brideHeading="Nadia"
              groomHeading="Dimas"
              size="md"
            />

            <div className="w-full max-w-2xl border-y border-[#151311]/18 py-4 sm:py-5 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#5e5449]">
                Minggu · 14 Februari 2027
              </div>
              <CoutureSplitHeadline
                key={`ch-${replaySeed}`}
                as="h1"
                className="text-3xl sm:text-5xl text-[#151311] tracking-[-0.02em]"
                style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
              >
                Nadia &amp; Dimas
              </CoutureSplitHeadline>
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#5e5449]">
                Menteng · Jakarta Pusat
              </div>
            </div>

            <AtelierMaskFrame
              maskShape="rect-passepartout"
              className="w-full max-w-xl h-28 sm:h-44 border border-[#9f7e48]/45 p-1 bg-[#fbf8f1]"
            >
              <div className="relative w-full h-full overflow-hidden flex items-center justify-center p-2">
                <Image
                  src={SIGNATURE_V2_ASSETS.crestWreath}
                  alt="Couture engraved crest"
                  fill
                  unoptimized
                  className="object-contain object-center"
                />
              </div>
            </AtelierMaskFrame>

            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#7a613a]">
                Dengan Hormat Mengundang Bapak/Ibu/Saudara/i
              </p>
              <p
                className="text-lg sm:text-xl text-[#151311]"
                style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
              >
                Rendra Pratama &amp; Keluarga
              </p>
            </div>

            <AnimatePlateButton
              label="Buka Surat Undangan"
              monogram="N·D"
              variant="ink"
            />
          </div>
        </div>
      </div>
    );
  }

  // view === "prototypes"
  return (
    <div
      data-testid="cs2-prototypes-suite"
      className="min-h-screen bg-[#f5efe4] text-[#161412] py-8 px-4 sm:px-8"
      style={{ fontFamily: 'var(--font-source-serif), Georgia, serif' }}
    >
      <div className="max-w-6xl mx-auto space-y-10">
        <header className="border-b border-[#161412]/20 pb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#7a613a]">
              KALANIKAH · CLASSIC SIGNATURE V2 · SECTION 4
            </p>
            <h1
              className="text-3xl sm:text-4xl mt-1"
              style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
            >
              Mandatory Creative Library Prototypes (1–6)
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setReplaySeed((n) => n + 1)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-[#161412] text-xs uppercase tracking-[0.2em] hover:bg-[#161412] hover:text-[#f5efe4] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Replay Timelines
          </button>
        </header>

        {/* PROTOTYPE 1 & 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-[#fbf8f1] border border-[#161412]/15 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#161412]/12 pb-2">
              <span className="text-[10px] uppercase tracking-[0.24em] text-[#7a613a]">
                PROTO 1 · MONOGRAM REVEAL
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#161412]">
                GSAP DrawSVG vs Motion pathLength
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 items-center text-center">
              <div className="border border-[#9f7e48]/30 p-3 flex flex-col items-center">
                <GsapMonogramEngraving key={`p1g-${replaySeed}`} monogram="S & D" size="sm" />
                <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-[#161412]">
                  Impl A: GSAP DrawSVG
                </p>
                <p className="text-[11px] text-[#5c5348]">Staggered timeline burin draw</p>
              </div>
              <div className="border border-[#161412]/12 p-3 flex flex-col items-center">
                <MotionMonogramComparison key={`p1m-${replaySeed}`} monogram="S & D" />
                <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-[#161412]">
                  Impl B: Motion pathLength
                </p>
                <p className="text-[11px] text-[#5c5348]">Single-ring SVG interpolation</p>
              </div>
            </div>
          </section>

          <section className="bg-[#fbf8f1] border border-[#161412]/15 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#161412]/12 pb-2">
              <span className="text-[10px] uppercase tracking-[0.24em] text-[#7a613a]">
                PROTO 2 · ENGRAVED ORNAMENT DRAWING
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#161412]">
                Custom Copperplate SVG vs Iconify Glyph
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 items-center">
              <div className="relative border border-[#9f7e48]/40 p-5 min-h-[140px] flex flex-col items-center justify-center bg-[#f8f2e7]">
                <SignatureV2EngravedCorners tone="ink" insetClassName="inset-1.5" sizeClassName="w-6 h-6" />
                <SignatureV2EngravedDivider tone="champagne" />
                <p className="mt-3 text-[10px] uppercase tracking-[0.18em]">
                  Impl A: Copperplate Hairline
                </p>
              </div>
              <div className="border border-[#161412]/12 p-5 min-h-[140px] flex flex-col items-center justify-center gap-3">
                {/* Direct MIT iconoven:fleur-de-lis & tabler:laurel-wreath sample inspected from Iconify */}
                <svg viewBox="0 0 24 24" className="w-10 h-10 text-[#8e6f3d]" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M12 2.75c1.5 2 2.25 4.25 2.25 6.5c0 2-1 3.25-2.25 4.75c-1.25-1.5-2.25-2.75-2.25-4.75c0-2.25.75-4.5 2.25-6.5M8.75 14c-.75-2.25-1.5-4-3-4.75C4.5 8.6 3 9.25 3 10.75c0 1 1 1.75 2 1.25m10.25 2c.75-2.25 1.5-4 3-4.75c1.25-.65 2.75 0 2.75 1.5c0 1-1 1.75-2 1.25" />
                  <rect width="8" height="2" x="8" y="14" rx=".5" />
                  <path d="M12 16v4" />
                </svg>
                <p className="text-[10px] uppercase tracking-[0.18em] text-center">
                  Impl B: Iconify 24px UI Stroke
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* PROTOTYPE 3 & 4 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-[#fbf8f1] border border-[#161412]/15 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#161412]/12 pb-2">
              <span className="text-[10px] uppercase tracking-[0.24em] text-[#7a613a]">
                PROTO 3 · TYPOGRAPHIC COVER REVEAL
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#161412]">
                React Bits SplitText vs Magic UI BlurFade
              </span>
            </div>
            <div className="space-y-4">
              <div className="border border-[#9f7e48]/35 p-4">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#7a613a] mb-1">
                  Impl A: GSAP SplitText Masked Settling (0ms Opacity Visible)
                </p>
                <CoutureSplitHeadline
                  key={`p3s-${replaySeed}`}
                  as="h2"
                  className="text-3xl text-[#151311]"
                  style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
                >
                  Sekarayu &amp; Damar Kusuma
                </CoutureSplitHeadline>
              </div>
              <div className="border border-[#161412]/12 p-4">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#7a613a] mb-1">
                  Impl B: Magic UI BlurFade (Motion Soft Focus)
                </p>
                <CoutureBlurFade key={`p3b-${replaySeed}`} immediate>
                  <p
                    className="text-3xl text-[#151311]"
                    style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
                  >
                    Sekarayu &amp; Damar Kusuma
                  </p>
                </CoutureBlurFade>
              </div>
            </div>
          </section>

          <section className="bg-[#fbf8f1] border border-[#161412]/15 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#161412]/12 pb-2">
              <span className="text-[10px] uppercase tracking-[0.24em] text-[#7a613a]">
                PROTO 4 · EDITORIAL IMAGE MASKING
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#161412]">
                Architectural Chamfer vs Oval vs Hover Mask
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <AtelierMaskFrame maskShape="chamfer-oct" className="aspect-[3/4] border border-[#9f7e48]/50">
                  <Image src="/assets/wedding/botanical-sage/couple.webp" alt="Mask Chamfer" width={200} height={260} className="w-full h-full object-cover object-top" />
                </AtelierMaskFrame>
                <p className="mt-1.5 text-[10px] uppercase tracking-[0.14em]">Chamfer Plate</p>
              </div>
              <div>
                <AtelierMaskFrame maskShape="oval-medallion" interactiveSheen className="aspect-[3/4] border border-[#9f7e48]/50">
                  <Image src="/assets/wedding/rose-terracotta/couple.webp" alt="Mask Medallion" width={200} height={260} className="w-full h-full object-cover object-top" />
                </AtelierMaskFrame>
                <p className="mt-1.5 text-[10px] uppercase tracking-[0.14em]">Oval + Sheen</p>
              </div>
              <div>
                <AtelierMaskFrame maskShape="tall-aperture" className="aspect-[3/4] border border-[#161412]/25 bg-[#f7f4ec] flex items-center justify-center p-3">
                  <Image src={SIGNATURE_V2_ASSETS.crestWreath} alt="Mask Aperture" width={200} height={260} unoptimized className="w-full h-full object-contain" />
                </AtelierMaskFrame>
                <p className="mt-1.5 text-[10px] uppercase tracking-[0.14em]">Couture Bevel</p>
              </div>
            </div>
          </section>
        </div>

        {/* PROTOTYPE 5 & 6 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-[#fbf8f1] border border-[#161412]/15 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#161412]/12 pb-2">
              <span className="text-[10px] uppercase tracking-[0.24em] text-[#7a613a]">
                PROTO 5 · FORMAL EVENT PROGRAMME
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#161412]">
                Engraved Folio Ledger vs Generic Cards
              </span>
            </div>
            <div className="border-y border-[#161412]/25 divide-y divide-[#161412]/14">
              {[
                { roman: "I", title: "Akad Nikah", time: "08:00 – 10:00 WIB", venue: "Pendopo Rumah Kaca" },
                { roman: "II", title: "Resepsi Malam", time: "19:00 – 21:30 WIB", venue: "Balai Samudra Atelier" },
              ].map((ev) => (
                <div key={ev.roman} className="py-3 grid grid-cols-[44px_1fr_auto] items-center gap-3">
                  <span
                    className="text-xl italic text-[#8e6f3d]"
                    style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
                  >
                    {ev.roman}.
                  </span>
                  <div>
                    <p
                      className="text-base text-[#151311]"
                      style={{ fontFamily: 'var(--font-bodoni), Georgia, serif' }}
                    >
                      {ev.title}
                    </p>
                    <p className="text-xs text-[#5d544a]">{ev.venue}</p>
                  </div>
                  <span className="text-[11px] uppercase tracking-[0.16em] tabular-nums text-[#7a613a]">
                    {ev.time}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-[#fbf8f1] border border-[#161412]/15 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#161412]/12 pb-2">
              <span className="text-[10px] uppercase tracking-[0.24em] text-[#7a613a]">
                PROTO 6 · ANIMATED OPENING &amp; FEEDBACK CTA
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#161412]">
                Animate UI Spring Plate vs Flat Hairline
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <AnimatePlateButton label="Buka Undangan" monogram="S·D" variant="ink" />
              <AnimateCopyBadgeButton
                copied={copiedDemo}
                onClick={() => setCopiedDemo((c) => !c)}
                label="Salin No. Rek"
                copiedLabel="Tersalin"
              />
            </div>
            <p className="text-xs text-[#5c5348]">
              Spring bevel bezel + animated Check/Copy icon transition inside WCAG &ge; 44px touch target.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
