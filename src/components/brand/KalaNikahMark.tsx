interface KalaNikahMarkProps {
  /** Pixel width & height (square emblem). */
  size?: number;
  /** "dark" renders espresso seal (for light backgrounds); "light" renders ivory seal (for dark panels). */
  variant?: "dark" | "light";
  className?: string;
}

/**
 * Geometric KalaNikah emblem: architectural wedding arch + diamond apex + K monogram.
 * Stays crisp from 20px navigation lockups up to large hero/editorial badges.
 */
export function KalaNikahMark({
  size = 28,
  variant = "dark",
  className = "",
}: KalaNikahMarkProps) {
  const isLight = variant === "light";

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="14" fill={isLight ? "#F8F4ED" : "#1C1713"} />
      <rect
        x="2.25"
        y="2.25"
        width="59.5"
        height="59.5"
        rx="12"
        stroke={isLight ? "#8F573C" : "#C9AE86"}
        strokeOpacity={isLight ? "0.3" : "0.48"}
        strokeWidth="1.25"
      />
      <path
        d="M16.5 48.5V30.5C16.5 21.94 23.44 15 32 15C40.56 15 47.5 21.94 47.5 30.5V48.5"
        stroke={isLight ? "#B89A72" : "#C9AE86"}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M13 48.5H51"
        stroke={isLight ? "#B89A72" : "#C9AE86"}
        strokeOpacity={isLight ? "0.78" : "0.72"}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <polygon points="32,8.5 34.2,11.2 32,13.9 29.8,11.2" fill={isLight ? "#8F573C" : "#D8C3A0"} />
      <path
        d="M25 26.5V43.5"
        stroke={isLight ? "#1C1713" : "#F8F4ED"}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M39 26.5L26.5 35L39.5 43.5"
        stroke={isLight ? "#1C1713" : "#F8F4ED"}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
