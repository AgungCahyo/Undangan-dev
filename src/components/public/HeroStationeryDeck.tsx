"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";

interface DeckItem {
  slug: string;
  label: string;
  couple: string;
  category: string;
  image: string;
  demoHref: string;
  accentBg: string;
}

const DECK_ITEMS: readonly DeckItem[] = [
  {
    slug: "botanical-sage",
    label: "Botanical Sage",
    couple: "Nadia & Dimas",
    category: "Botanical · Sage",
    image: "/assets/wedding/botanical-sage/cover.webp",
    demoHref: "/i/nadia-dimas",
    accentBg: "#243b30",
  },
  {
    slug: "editorial-gold",
    label: "Editorial Gold",
    couple: "Laras & Ardian",
    category: "Editorial · Emas",
    image: "/images/templates/thumb-editorial-gold.jpg?v=20261230",
    demoHref: "/templates/editorial-gold",
    accentBg: "#5c4223",
  },
  {
    slug: "the-letter",
    label: "The Letter",
    couple: "Elena & Adrian",
    category: "Klasik · Stationery",
    image: "/images/templates/thumb-the-letter.jpg?v=20261230",
    demoHref: "/templates/the-letter",
    accentBg: "#6a2e2e",
  },
  {
    slug: "balai-keraton",
    label: "Balai Keraton",
    couple: "Ratri & Mahendra",
    category: "Nusantara · Burgundy",
    image: "/images/templates/thumb-classic-burgundy.jpg?v=20261230",
    demoHref: "/templates/classic-burgundy",
    accentBg: "#49191e",
  },
];

const REST_TRANSFORMS = [
  { rotate: -2, x: 0, y: 0, scale: 1 },
  { rotate: 5, x: 26, y: 14, scale: 0.94 },
  { rotate: -6, x: -24, y: 26, scale: 0.89 },
  { rotate: 8, x: 38, y: 34, scale: 0.85 },
];

export function HeroStationeryDeck() {
  const [activeIndex, setActiveIndex] = useState(0);
  const prefersReduced = useReducedMotion();

  const cycleNext = () => setActiveIndex((prev) => (prev + 1) % DECK_ITEMS.length);
  const cyclePrev = () =>
    setActiveIndex((prev) => (prev - 1 + DECK_ITEMS.length) % DECK_ITEMS.length);

  const ordered = DECK_ITEMS.map((item, idx) => {
    const offset = (idx - activeIndex + DECK_ITEMS.length) % DECK_ITEMS.length;
    return { item, offset, idx };
  });

  const active = DECK_ITEMS[activeIndex]!;

  return (
    <div className="relative flex flex-col items-center justify-center py-4 sm:py-6 select-none">
      {/* Pressed botanical & wax seal stationery props behind/around the deck */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/templates/garden-pressed-sprig.webp"
        alt=""
        aria-hidden="true"
        width={180}
        height={240}
        className="pointer-events-none hidden sm:block absolute -top-6 -left-8 w-28 lg:w-36 opacity-80 -rotate-12 mix-blend-multiply"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/templates/letter-postage-stamp.webp"
        alt=""
        aria-hidden="true"
        width={120}
        height={140}
        className="pointer-events-none hidden sm:block absolute -top-4 right-2 lg:right-6 w-20 lg:w-24 rotate-12 kn-print-shadow rounded-[4px] opacity-95"
      />

      {/* Interactive tilted stationery stack */}
      <div className="relative w-full max-w-[290px] sm:max-w-[330px] lg:max-w-[350px] aspect-[3/4] mx-auto">
        {ordered.map(({ item, offset }) => {
          const pose = REST_TRANSFORMS[offset] ?? REST_TRANSFORMS[3]!;
          const isFront = offset === 0;
          return (
            <motion.div
              key={item.slug}
              initial={false}
              animate={{
                rotate: prefersReduced ? 0 : pose.rotate,
                x: prefersReduced ? 0 : pose.x,
                y: prefersReduced ? 0 : pose.y,
                scale: isFront ? 1 : pose.scale,
                zIndex: DECK_ITEMS.length - offset,
                opacity: offset > 2 ? 0.65 : 1,
              }}
              transition={
                prefersReduced
                  ? { duration: 0.1 }
                  : { type: "spring", stiffness: 260, damping: 24, mass: 0.85 }
              }
              onClick={() => {
                if (!isFront) setActiveIndex(DECK_ITEMS.findIndex((d) => d.slug === item.slug));
              }}
              className={`absolute inset-0 rounded-[14px] overflow-hidden border-[6px] border-[#fffdf9] kn-print-shadow ${
                isFront ? "cursor-default" : "cursor-pointer hover:brightness-105"
              }`}
              style={{ backgroundColor: item.accentBg }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolvePreviewImageUrl(item.image, 828)}
                alt={`Pratinjau undangan ${item.label}`}
                width={640}
                height={853}
                fetchPriority={isFront ? "high" : "auto"}
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
              {isFront ? (
                <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/20 to-transparent flex flex-col justify-end p-5 text-[#fdf8f1]">
                  <p className="text-xs tracking-[0.04em] text-[#e7d8c5]">{item.category}</p>
                  <p className="font-display italic text-3xl leading-tight mt-0.5">
                    {item.couple}
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#f5e7d2]">{item.label}</span>
                    <Link
                      href={item.demoHref}
                      className="inline-flex items-center gap-1 rounded-full bg-[#fdf8f1] text-[#1e1512] px-3.5 py-2 text-xs font-semibold hover:bg-[#f2e7d5] transition-colors whitespace-nowrap min-h-[36px]"
                    >
                      Buka
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : null}
            </motion.div>
          );
        })}

        {/* Signature wax seal sticker anchored to bottom-left corner */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/templates/letter-wax-seal.webp"
          alt=""
          aria-hidden="true"
          width={96}
          height={96}
          className="pointer-events-none absolute -bottom-6 -left-6 sm:-left-8 z-20 w-16 sm:w-20 h-16 sm:h-20 object-contain drop-shadow-[0_8px_14px_rgba(30,21,18,0.3)] -rotate-12"
        />
      </div>

      {/* Tactile deck controls */}
      <div className="mt-9 sm:mt-11 flex items-center gap-3">
        <button
          type="button"
          onClick={cyclePrev}
          aria-label="Lihat desain sebelumnya"
          className="inline-flex items-center justify-center h-11 w-11 rounded-full border border-[var(--ed-rule-strong)] bg-[#fffdf9] text-[var(--ed-ink)] hover:bg-[var(--ed-linen)] hover:border-[var(--ed-ink)] transition-colors"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2 px-1">
          {DECK_ITEMS.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.slug}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Tampilkan kartu ${item.label}`}
                aria-pressed={isActive}
                className={`h-2 rounded-full transition-all duration-200 ${
                  isActive
                    ? "w-7 bg-[var(--ed-primary)]"
                    : "w-2 bg-[var(--ed-rule-strong)] hover:bg-[var(--ed-accent)]"
                }`}
              />
            );
          })}
        </div>
        <button
          type="button"
          onClick={cycleNext}
          aria-label="Lihat desain berikutnya"
          className="inline-flex items-center justify-center h-11 w-11 rounded-full border border-[var(--ed-rule-strong)] bg-[#fffdf9] text-[var(--ed-ink)] hover:bg-[var(--ed-linen)] hover:border-[var(--ed-ink)] transition-colors"
        >
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 text-xs text-[var(--ed-ink-muted)] tabular-nums">
        {activeIndex + 1} / {DECK_ITEMS.length} · Ketuk kartu untuk melihat contoh {active.label}
      </p>
    </div>
  );
}
