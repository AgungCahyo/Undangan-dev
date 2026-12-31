import React from "react";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { BRAND_DOMAIN, BRAND_NAME, BRAND_TAGLINE } from "@/src/config/brand";

export const BRAND_OG_SIZE = { width: 1200, height: 630 };

async function loadBrandFont(): Promise<ArrayBuffer | null> {
  try {
    const filePath = path.join(process.cwd(), "public", "fonts", "DMSans-Regular.ttf");
    const buffer = await readFile(filePath);
    return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  } catch {
    return null;
  }
}

async function loadHeroPhotoDataUri(): Promise<string | null> {
  try {
    const photoPath = path.join(
      process.cwd(),
      "public",
      "assets",
      "wedding",
      "editorial-gold",
      "cover.webp"
    );
    const raw = await readFile(photoPath);
    const sharpMod = await import("sharp");
    const sharpFn = sharpMod.default ?? sharpMod;
    if (typeof sharpFn !== "function") return null;

    const jpeg = await sharpFn(raw)
      .resize(460, 560, { fit: "cover", position: "center" })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * Generates the branded 1200×630 KalaNikah platform OpenGraph / Twitter share card.
 * Completely independent from sample couple OG cards used on /i/[slug] routes.
 */
export async function renderBrandOg(): Promise<ImageResponse> {
  const [dmSansData, photoDataUri] = await Promise.all([
    loadBrandFont(),
    loadHeroPhotoDataUri(),
  ]);

  const fonts = dmSansData
    ? [{ name: "DM Sans", data: dmSansData, style: "normal" as const, weight: 400 as const }]
    : [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: "#1C1713",
          backgroundImage:
            "radial-gradient(circle at 22% 28%, rgba(184, 154, 114, 0.16) 0%, rgba(28, 23, 19, 0) 58%)",
          color: "#F8F4ED",
          fontFamily: dmSansData ? "DM Sans" : "sans-serif",
          padding: 42,
        }}
      >
        {/* Subtle gold architectural frame */}
        <div
          style={{
            position: "absolute",
            inset: 22,
            border: "1px solid rgba(201, 174, 134, 0.3)",
            borderRadius: 14,
            display: "flex",
          }}
        />

        {/* Left editorial column */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            paddingLeft: 30,
            paddingRight: 44,
            paddingTop: 22,
            paddingBottom: 22,
          }}
        >
          {/* Brand emblem lockup */}
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <svg viewBox="0 0 64 64" width="60" height="60" fill="none">
              <rect
                width="64"
                height="64"
                rx="14"
                fill="#261F1A"
                stroke="#C9AE86"
                strokeOpacity="0.6"
                strokeWidth="1.5"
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
              <path d="M25 26.5V43.5" stroke="#F8F4ED" strokeWidth="3.2" strokeLinecap="round" />
              <path
                d="M39 26.5L26.5 35L39.5 43.5"
                stroke="#F8F4ED"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: 34,
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  color: "#F8F4ED",
                  lineHeight: 1.05,
                }}
              >
                {BRAND_NAME}
              </span>
              <span
                style={{
                  marginTop: 4,
                  fontSize: 15,
                  color: "#C9AE86",
                  letterSpacing: "0.06em",
                }}
              >
                {BRAND_DOMAIN}
              </span>
            </div>
          </div>

          {/* Primary headline */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div
              style={{
                fontSize: 15,
                color: "#C9AE86",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
              }}
            >
              {BRAND_TAGLINE}
            </div>
            <div
              style={{
                fontSize: 48,
                lineHeight: 1.15,
                letterSpacing: "-0.02em",
                color: "#F8F4ED",
                maxWidth: 590,
              }}
            >
              Undangan pernikahan digital yang hangat &amp; berkarakter.
            </div>
            <div
              style={{
                fontSize: 20,
                lineHeight: 1.5,
                color: "#C2B6A6",
                maxWidth: 560,
              }}
            >
              15 desain editorial, musik tersinkron, RSVP langsung, ucapan, dan tautan personal
              WhatsApp dalam satu ruang kerja.
            </div>
          </div>

          {/* Footer rule */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              fontSize: 16,
              color: "#D8C3A0",
            }}
          >
            <span>Coba Gratis</span>
            <span style={{ opacity: 0.45 }}>•</span>
            <span>Tanpa Langganan Bulanan</span>
            <span style={{ opacity: 0.45 }}>•</span>
            <span>{BRAND_DOMAIN}</span>
          </div>
        </div>

        {/* Right arch-framed visual showcase */}
        <div
          style={{
            width: 390,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            paddingRight: 20,
          }}
        >
          <div
            style={{
              width: 360,
              height: 492,
              borderRadius: "180px 180px 18px 18px",
              overflow: "hidden",
              border: "1px solid rgba(201, 174, 134, 0.45)",
              display: "flex",
              backgroundColor: "#261F1A",
              position: "relative",
              boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
            }}
          >
            {photoDataUri ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoDataUri}
                alt=""
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#C9AE86",
                  fontSize: 28,
                }}
              >
                {BRAND_NAME}
              </div>
            )}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(180deg, rgba(28,23,19,0.08) 0%, rgba(28,23,19,0.52) 100%)",
                display: "flex",
              }}
            />
          </div>
        </div>
      </div>
    ),
    {
      ...BRAND_OG_SIZE,
      fonts,
    }
  );
}
