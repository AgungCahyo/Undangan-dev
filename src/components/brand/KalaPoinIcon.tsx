import { useId } from "react";

interface KalaPoinIconProps {
  /** Pixel width & height (square coin emblem). */
  size?: number;
  /**
   * "brand": minted warm champagne-gold & espresso KalaNikah coin seal (for cards, headers, and prices).
   * "current": crisp monochrome outline + K monogram inheriting currentColor (for dark buttons & nav states).
   */
  variant?: "brand" | "current";
  strokeWidth?: number;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

/**
 * Branded KalaPoin emblem derived directly from KalaNikahMark:
 * minted coin ring + 4-point diamond apex + architectural K monogram.
 */
export function KalaPoinIcon({
  size = 16,
  variant = "brand",
  strokeWidth = 1.8,
  className = "",
  "aria-hidden": ariaHidden = true,
}: KalaPoinIconProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `kp-coin-${uid}`;

  if (variant === "current") {
    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        aria-hidden={ariaHidden}
        className={`shrink-0 ${className}`}
      >
        {/* Outer coin rim */}
        <circle cx="12" cy="12" r="9.75" stroke="currentColor" strokeWidth={strokeWidth} />
        {/* Inner engraved coin ring */}
        <circle
          cx="12"
          cy="12"
          r="7.4"
          stroke="currentColor"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        {/* KalaNikah diamond apex at 12 o'clock */}
        <polygon points="12,3.4 13.05,4.65 12,5.9 10.95,4.65" fill="currentColor" />
        {/* Architectural K monogram */}
        <path
          d="M9.35 8.2V15.8"
          stroke="currentColor"
          strokeWidth={Math.max(1.75, strokeWidth)}
          strokeLinecap="round"
        />
        <path
          d="M14.95 8.2L9.95 12L15.1 15.8"
          stroke="currentColor"
          strokeWidth={Math.max(1.75, strokeWidth)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden={ariaHidden}
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="3" y1="2" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EFE1C6" />
          <stop offset="55%" stopColor="#D8C3A0" />
          <stop offset="100%" stopColor="#B89A72" />
        </linearGradient>
      </defs>

      {/* Warm minted coin body */}
      <circle cx="12" cy="12" r="10.25" fill={`url(#${gradId})`} />
      {/* Terracotta-espresso outer rim */}
      <circle cx="12" cy="12" r="10.25" stroke="#8F573C" strokeOpacity="0.68" strokeWidth="1.15" />
      {/* Inner recessed coin ring */}
      <circle cx="12" cy="12" r="7.75" stroke="#1C1713" strokeOpacity="0.22" strokeWidth="0.9" />
      {/* Subtle top rim highlight */}
      <path
        d="M6.8 6.4A7.6 7.6 0 0 1 17.2 6.4"
        stroke="#F8F4ED"
        strokeOpacity="0.58"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      {/* Signature KalaNikah diamond apex */}
      <polygon points="12,3.15 13.15,4.45 12,5.75 10.85,4.45" fill="#8F573C" />
      {/* Crisp Espresso K monogram */}
      <path
        d="M9.3 8.15V15.85"
        stroke="#1C1713"
        strokeWidth="2.15"
        strokeLinecap="round"
      />
      <path
        d="M15.05 8.15L9.95 12L15.2 15.85"
        stroke="#1C1713"
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
