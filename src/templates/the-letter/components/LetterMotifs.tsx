"use client";

import Image from "next/image";

export const LETTER_ASSETS = {
  waxSeal: "/images/templates/letter-wax-seal.webp",
  botanicalRose: "/images/templates/letter-botanical-rose.webp",
  postageStamp: "/images/templates/letter-postage-stamp.webp",
  pressedPetals: "/images/templates/the-letter/pressed-petals.webp",
  roseBudSpray: "/images/templates/the-letter/rose-bud-spray.webp",
  postmarkRing: "/images/templates/the-letter/postmark-ring.webp",
  inkFlourish: "/images/templates/the-letter/ink-flourish.webp",
} as const;

/**
 * Bespoke realistic bordeaux wax seal (WebP alpha-extracted)
 * with optional live couple monogram centered inside the wreath ring.
 */
export function LetterWaxSeal({
  monogram,
  size = 92,
  className = "",
  priority = false,
}: {
  monogram?: string;
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <span
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden={!monogram}
    >
      <Image
        src={LETTER_ASSETS.waxSeal}
        alt=""
        fill
        priority={priority}
        unoptimized
        sizes={`${size}px`}
        className="object-contain pointer-events-none drop-shadow-[0_10px_18px_rgba(45,31,33,0.28)]"
      />
      {monogram && (
        <span
          className="relative z-10 lt-display text-[var(--lt-on-wax)] tracking-[0.06em] leading-none text-center pointer-events-none"
          style={{
            fontSize: Math.max(12, Math.round(size * 0.22)),
            textShadow: "0 1px 2px rgba(32, 10, 15, 0.55)",
          }}
        >
          {monogram}
        </span>
      )}
    </span>
  );
}

/**
 * Watercolor & sepia-ink dusty rose sprig (WebP alpha-extracted).
 */
export function LetterBotanicalRose({
  className = "",
  priority = false,
  sway = false,
}: {
  className?: string;
  priority?: boolean;
  sway?: boolean;
}) {
  return (
    <Image
      src={LETTER_ASSETS.botanicalRose}
      alt=""
      width={360}
      height={360}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${sway ? "lt-rose-breathe" : ""} ${className}`}
    />
  );
}

/**
 * Slender sepia-ink blush rosebud spray (WebP alpha-extracted), paired asymmetrically with full rose.
 */
export function LetterRoseBudSpray({
  className = "",
  priority = false,
  sway = false,
}: {
  className?: string;
  priority?: boolean;
  sway?: boolean;
}) {
  return (
    <Image
      src={LETTER_ASSETS.roseBudSpray}
      alt=""
      width={434}
      height={700}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${sway ? "lt-rose-breathe" : ""} ${className}`}
    />
  );
}

/**
 * Scattered dried dusty-rose & ivory pressed petals (WebP alpha-extracted).
 */
export function LetterPressedPetals({
  className = "",
  drift = false,
}: {
  className?: string;
  drift?: boolean;
}) {
  return (
    <Image
      src={LETTER_ASSETS.pressedPetals}
      alt=""
      width={700}
      height={529}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${drift ? "lt-petal-drift" : ""} ${className}`}
    />
  );
}

/**
 * Perforated French romantic olive-branch & twin-heart postage stamp (WebP alpha-extracted).
 */
export function LetterPostageStamp({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={LETTER_ASSETS.postageStamp}
      alt=""
      width={220}
      height={264}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain drop-shadow-[0_6px_14px_rgba(45,31,33,0.16)] ${className}`}
    />
  );
}

/**
 * Distressed sepia-burgundy postal cancellation ring ink stamp (WebP alpha-extracted).
 */
export function LetterPostmarkRing({
  label,
  subLabel,
  dateLabel,
  className = "",
  lightOnDark = false,
}: {
  label?: string;
  subLabel?: string;
  dateLabel?: string;
  className?: string;
  lightOnDark?: boolean;
}) {
  const caption = [label, dateLabel, subLabel].filter(Boolean).join(" · ");
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none select-none inline-flex items-center justify-center ${className}`}
    >
      <Image
        src={LETTER_ASSETS.postmarkRing}
        alt=""
        width={480}
        height={479}
        unoptimized
        className={`w-full h-full object-contain ${
          lightOnDark ? "invert brightness-150" : "lt-stamp-ink"
        }`}
      />
      {caption && <span className="sr-only">{caption}</span>}
    </span>
  );
}

/**
 * Antique sepia-burgundy copperplate fountain-pen flourish with heart loop (WebP alpha-extracted).
 */
export function LetterInkFlourish({
  className = "w-48 h-auto",
}: {
  className?: string;
}) {
  return (
    <Image
      src={LETTER_ASSETS.inkFlourish}
      alt=""
      width={780}
      height={91}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain lt-stamp-ink ${className}`}
    />
  );
}

/**
 * Fine correspondence hairline divider with tiny sepia diamond dot.
 */
export function LetterEnvelopeDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px w-12 sm:w-20 bg-[var(--lt-rule)]" />
      <span className="h-1.5 w-1.5 rotate-45 border border-[var(--lt-rose)]/70" />
      <span className="h-px w-12 sm:w-20 bg-[var(--lt-rule)]" />
    </div>
  );
}
