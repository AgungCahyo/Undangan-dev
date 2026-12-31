import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/**
 * Platform favicon (32×32 PNG) displaying the KalaNikah arch + K monogram mark.
 * Decoupled from sample couple data so every route shows the platform brand icon.
 */
export default function Icon() {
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
          borderRadius: 7,
        }}
      >
        <svg viewBox="0 0 64 64" width="32" height="32" fill="none">
          <path
            d="M15.5 50V30C15.5 20.89 22.89 13.5 32 13.5C41.11 13.5 48.5 20.89 48.5 30V50"
            stroke="#C9AE86"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path d="M12.5 50H51.5" stroke="#C9AE86" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M24.5 25.5V43.5" stroke="#F8F4ED" strokeWidth="4.6" strokeLinecap="round" />
          <path
            d="M39.5 25.5L26.5 34.5L40 43.5"
            stroke="#F8F4ED"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
