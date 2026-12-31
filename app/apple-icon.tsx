import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/**
 * Apple Touch Icon (180×180 PNG) displaying the KalaNikah arch + K monogram seal.
 * Full-bleed espresso background lets iOS apply its native rounded mask cleanly.
 */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1C1713",
        }}
      >
        <svg viewBox="0 0 64 64" width="156" height="156" fill="none">
          <rect
            x="2.25"
            y="2.25"
            width="59.5"
            height="59.5"
            rx="11"
            stroke="#C9AE86"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <path
            d="M16.5 48.5V30.5C16.5 21.94 23.44 15 32 15C40.56 15 47.5 21.94 47.5 30.5V48.5"
            stroke="#C9AE86"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M13 48.5H51"
            stroke="#C9AE86"
            strokeOpacity="0.72"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <polygon points="32,8.5 34.2,11.2 32,13.9 29.8,11.2" fill="#D8C3A0" />
          <path d="M25 26.5V43.5" stroke="#F8F4ED" strokeWidth="3.3" strokeLinecap="round" />
          <path
            d="M39 26.5L26.5 35L39.5 43.5"
            stroke="#F8F4ED"
            strokeWidth="3.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
