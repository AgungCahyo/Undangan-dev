"use client";

import Image from "next/image";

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
        src="/images/templates/letter-wax-seal.webp"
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
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/images/templates/letter-botanical-rose.webp"
      alt=""
      width={360}
      height={360}
      priority={priority}
      unoptimized
      aria-hidden="true"
      className={`pointer-events-none select-none object-contain ${className}`}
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
      src="/images/templates/letter-postage-stamp.webp"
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
 * Circular sepia-ink postmark cancellation stamp (inline SVG).
 */
export function LetterPostmarkRing({
  label = "CORRESPONDANCE",
  subLabel = "PARIS · ID",
  dateLabel = "",
  className = "",
}: {
  label?: string;
  subLabel?: string;
  dateLabel?: string;
  className?: string;
}) {
  const safeTop = (label || "CORRESPONDANCE").toUpperCase().slice(0, 18);
  const safeBottom = (subLabel || "PAR AVION").toUpperCase().slice(0, 16);
  const safeCenter = (dateLabel || "LOVE POST").toUpperCase().slice(0, 12);

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <circle cx="60" cy="60" r="54" stroke="currentColor" strokeWidth="1.2" opacity="0.72" />
      <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="0.7" opacity="0.52" />
      <path d="M22 49h76M22 71h76" stroke="currentColor" strokeWidth="0.75" opacity="0.5" />
      <text
        x="60"
        y="34"
        textAnchor="middle"
        fill="currentColor"
        fontSize="7"
        letterSpacing="1.8"
        fontFamily="var(--kn-tpl-font-mono)"
        opacity="0.82"
      >
        {safeTop}
      </text>
      <text
        x="60"
        y="63"
        textAnchor="middle"
        fill="currentColor"
        fontSize="9"
        letterSpacing="1.4"
        fontWeight="600"
        fontFamily="var(--kn-tpl-font-mono)"
        opacity="0.9"
      >
        {safeCenter}
      </text>
      <text
        x="60"
        y="89"
        textAnchor="middle"
        fill="currentColor"
        fontSize="6.5"
        letterSpacing="1.5"
        fontFamily="var(--kn-tpl-font-mono)"
        opacity="0.75"
      >
        {safeBottom}
      </text>
    </svg>
  );
}

/**
 * Fountain-pen ink flourish divider with hollow delicate heart center (inline SVG).
 */
export function LetterInkFlourish({ className = "w-44 h-7 text-[var(--lt-rose)]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 32"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M8 17c26 0 42-6 64-6 14 0 23 5 30 9"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
        opacity="0.78"
      />
      <path
        d="M212 17c-26 0-42-6-64-6-14 0-23 5-30 9"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
        opacity="0.78"
      />
      <path
        d="M52 17c8 5 18 5 26 0M168 17c-8 5-18 5-26 0"
        stroke="currentColor"
        strokeWidth="0.7"
        strokeLinecap="round"
        opacity="0.48"
      />
      <path
        d="M110 23.2c-4.6-3.4-8.2-6.5-8.2-10 0-2.7 2.1-4.7 4.7-4.7 1.6 0 2.9.8 3.5 2 .6-1.2 1.9-2 3.5-2 2.6 0 4.7 2 4.7 4.7 0 3.5-3.6 6.6-8.2 10Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
        opacity="0.9"
      />
    </svg>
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
