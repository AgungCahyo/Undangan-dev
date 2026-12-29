import React from "react";
import { groomFirstName, brideNickname } from "@/src/data/couple";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { invitation } from "@/src/data/invitation";
import { defaultTheme, themes } from "../../data/theme";

export const OG_SIZE = { width: 1200, height: 630 };
const OG_PHOTO_PANEL = { width: 500, height: 630 };
const MAX_COVER_BYTES = 8 * 1024 * 1024;
const COVER_FETCH_TIMEOUT_MS = 4000;
const OG_TARGET_BYTES = 300 * 1024;

type SharpFactory = (input: Buffer) => import("sharp").Sharp;

let sharpLoader: Promise<SharpFactory | null> | null = null;

async function loadSharp(): Promise<SharpFactory | null> {
  if (!sharpLoader) {
    sharpLoader = import("sharp")
      .then((mod) => {
        const fn = (mod as { default?: SharpFactory }).default ?? (mod as unknown as SharpFactory);
        return typeof fn === "function" ? fn : null;
      })
      .catch(() => null);
  }
  return sharpLoader;
}

async function loadFont(fileName: string): Promise<ArrayBuffer | null> {
  try {
    const filePath = path.join(process.cwd(), "public", fileName);
    const buffer = await readFile(filePath);
    return buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    );
  } catch {
    return null;
  }
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Strips any leaked `~<token>` or collision suffix (`-2`, `-3`, timestamp) from
 * a bare URL guest segment when a verified DB `guest_links.name` row is absent.
 * Never call this on verified DB names so legitimate hyphens are preserved.
 */
export function sanitizeGuestFallbackName(rawGuest?: string | null): string {
  if (!rawGuest) return "";
  const withoutToken = safeDecode(rawGuest).replace(/~[0-9a-f]{16}$/i, "");
  const normalized = withoutToken.replace(/\s+/g, " ").trim();
  if (!normalized) return "";
  // Strip collision suffixes produced by allocateUniqueGuestSlug (`-2`..`-999` or timestamp)
  const stripped = normalized.replace(/^(.*\S)-(\d{1,3}|\d{10,})$/, "$1").trim();
  return stripped || normalized;
}

const TEMPLATE_SAMPLE_PREFIXES = [
  "/assets/wedding/",
  "/images/",
];

/**
 * Detects empty, bundled, or template-default cover photos that must NOT be
 * rendered as a couple's OG photo (fall back to the text-only layout instead).
 */
export function isTemplateSampleCoverImage(src?: string | null): boolean {
  if (!src) return true;
  const trimmed = src.trim();
  if (!trimmed) return true;
  if (trimmed === "/og-image.jpg") return true;
  if (TEMPLATE_SAMPLE_PREFIXES.some((prefix) => trimmed.startsWith(prefix))) {
    return true;
  }
  // Any relative path cannot be a user-uploaded Supabase Storage asset.
  if (trimmed.startsWith("/")) return true;

  try {
    const parsed = new URL(trimmed);
    const pathname = parsed.pathname.toLowerCase();
    if (pathname === "/og-image.jpg") return true;
    if (TEMPLATE_SAMPLE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      return true;
    }
  } catch {
    return true;
  }

  return false;
}

/**
 * Strictly allows only HTTPS public Supabase Storage URLs (matching next.config.ts
 * remotePatterns and src/lib/image-optimization.ts). Rejects private/arbitrary hosts,
 * custom ports, credentials, and non-image schemes to prevent SSRF.
 */
export function isAllowedOgImageUrl(src?: string | null): boolean {
  if (!src || isTemplateSampleCoverImage(src)) return false;
  const trimmed = src.trim();

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.port && parsed.port !== "443") return false;
  if (!parsed.pathname.startsWith("/storage/v1/object/public/")) return false;

  const host = parsed.hostname.toLowerCase();
  if (host.endsWith(".supabase.co")) return true;

  const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (configured) {
    try {
      return host === new URL(configured).hostname.toLowerCase();
    } catch {
      return false;
    }
  }

  return false;
}

function parseObjectPosition(raw?: string | null): { x: number; y: number } | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned === "50% 50%" || cleaned === "center" || cleaned === "center center") {
    return null;
  }

  const keywordMap: Record<string, number> = {
    left: 0,
    top: 0,
    center: 0.5,
    right: 1,
    bottom: 1,
  };

  const parts = cleaned.split(/\s+/);
  const parsePart = (value: string | undefined, fallback: number): number | null => {
    if (!value) return fallback;
    if (value in keywordMap) return keywordMap[value]!;
    if (value.endsWith("%")) {
      const num = Number.parseFloat(value.slice(0, -1));
      if (!Number.isFinite(num)) return null;
      return Math.min(1, Math.max(0, num / 100));
    }
    return null;
  };

  const x = parsePart(parts[0], 0.5);
  const y = parsePart(parts[1], 0.5);
  if (x === null || y === null) return null;
  return { x, y };
}

/**
 * Crops any portrait or landscape cover photo into a 500x630 JPEG data URI while
 * avoiding cut-off faces. Honors explicit `objectPosition` framing when customized,
 * otherwise uses sharp's salient/face-aware `attention` crop (top-biased fallback).
 */
export async function prepareCoverDataUriFromBuffer(
  input: Buffer,
  objectPosition?: string | null
): Promise<string | null> {
  const sharp = await loadSharp();
  if (!sharp) return null;

  try {
    const base = sharp(input).rotate();
    const meta = await base.metadata();
    const srcW = meta.width ?? 0;
    const srcH = meta.height ?? 0;
    if (srcW < 40 || srcH < 40) return null;

    // Account for EXIF orientations 5-8 which swap width and height after .rotate()
    const swapped =
      meta.orientation === 5 ||
      meta.orientation === 6 ||
      meta.orientation === 7 ||
      meta.orientation === 8;
    const effectiveW = swapped ? srcH : srcW;
    const effectiveH = swapped ? srcW : srcH;

    const targetW = OG_PHOTO_PANEL.width;
    const targetH = OG_PHOTO_PANEL.height;
    const targetAspect = targetW / targetH;
    const srcAspect = effectiveW / effectiveH;

    const explicitFocal = parseObjectPosition(objectPosition);
    let pipeline = sharp(input).rotate();

    if (explicitFocal) {
      let cropW = effectiveW;
      let cropH = effectiveH;
      if (srcAspect > targetAspect) {
        cropW = Math.round(effectiveH * targetAspect);
      } else {
        cropH = Math.round(effectiveW / targetAspect);
      }
      const left = Math.max(
        0,
        Math.min(effectiveW - cropW, Math.round((effectiveW - cropW) * explicitFocal.x))
      );
      // Slight upward safety bias on tall crops isn't applied when user picked explicit y
      const top = Math.max(
        0,
        Math.min(effectiveH - cropH, Math.round((effectiveH - cropH) * explicitFocal.y))
      );
      pipeline = pipeline
        .extract({ left, top, width: cropW, height: cropH })
        .resize(targetW, targetH, { fit: "fill" });
    } else if (srcAspect < targetAspect * 0.92) {
      // Very tall portrait: anchor near top so heads/faces stay inside frame
      pipeline = pipeline.resize(targetW, targetH, {
        fit: "cover",
        position: "north",
      });
    } else {
      // Landscape, square, or standard portrait: attention focuses on faces/skin tones
      pipeline = pipeline.resize(targetW, targetH, {
        fit: "cover",
        position: "attention",
      });
    }

    const jpeg = await pipeline.jpeg({ quality: 84, mozjpeg: true }).toBuffer();
    if (!jpeg.length) return null;
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

async function fetchAllowedCoverDataUri(
  coverImageUrl?: string | null,
  coverObjectPosition?: string | null
): Promise<string | null> {
  if (!isAllowedOgImageUrl(coverImageUrl)) return null;
  const url = coverImageUrl!.trim();

  try {
    const res = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(COVER_FETCH_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return null;

    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    if (!contentType.startsWith("image/") || contentType.includes("svg")) {
      return null;
    }

    const declaredLength = Number(res.headers.get("content-length") ?? "0");
    if (declaredLength > MAX_COVER_BYTES) return null;

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > MAX_COVER_BYTES) {
      return null;
    }

    return await prepareCoverDataUriFromBuffer(Buffer.from(arrayBuf), coverObjectPosition);
  } catch {
    return null;
  }
}

function resolveCoupleNameFontSize(
  coupleLabel: string,
  hasPhoto: boolean
): number {
  const len = coupleLabel.length;
  if (hasPhoto) {
    if (len > 42) return 38;
    if (len > 30) return 46;
    if (len > 22) return 54;
    if (len > 15) return 64;
    return 72;
  }
  if (len > 42) return 46;
  if (len > 30) return 56;
  if (len > 20) return 68;
  return 80;
}

function resolveGuestNameFontSize(guestName: string, hasPhoto: boolean): number {
  const len = guestName.length;
  if (hasPhoto) {
    if (len > 48) return 24;
    if (len > 32) return 28;
    if (len > 20) return 34;
    return 40;
  }
  if (len > 48) return 28;
  if (len > 32) return 34;
  if (len > 20) return 42;
  return 50;
}

function truncateDisplay(value: string, maxLen: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export interface InvitationOgOptions {
  brideShort?: string;
  groomShort?: string;
  displayDate?: string;
  themeName?: keyof typeof themes;
  coverImageUrl?: string | null;
  coverObjectPosition?: string | null;
  format?: "png" | "jpeg";
  /**
   * Internal pre-cropped data URI (used by deterministic render tests/scripts).
   * Production routes should pass `coverImageUrl` instead so strict allowlisting applies.
   */
  preloadedCoverDataUri?: string | null;
}

async function encodeImageResponse(
  response: ImageResponse,
  format: "png" | "jpeg"
): Promise<Response> {
  if (format !== "jpeg") return response;

  const sharp = await loadSharp();
  if (!sharp) return response;

  try {
    const pngBuffer = Buffer.from(await response.arrayBuffer());
    let jpegBuffer = await sharp(pngBuffer)
      .jpeg({ quality: 84, mozjpeg: true, chromaSubsampling: "4:2:0" })
      .toBuffer();

    if (jpegBuffer.byteLength > OG_TARGET_BYTES) {
      jpegBuffer = await sharp(pngBuffer)
        .jpeg({ quality: 72, mozjpeg: true, chromaSubsampling: "4:2:0" })
        .toBuffer();
    }

    return new Response(new Uint8Array(jpegBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(jpegBuffer.byteLength),
        "Cache-Control": "public, max-age=0, s-maxage=60, must-revalidate",
      },
    });
  } catch {
    return response;
  }
}

export async function renderInvitationOg(
  guestParam?: string,
  options?: InvitationOgOptions
): Promise<Response> {
  const rawGuest = guestParam ? safeDecode(guestParam).trim() : "";
  const guestName = truncateDisplay(rawGuest, 72);
  const showGuest = Boolean(guestName && guestName.toLowerCase() !== "tamu");

  const theme =
    themes[options?.themeName && options.themeName in themes ? options.themeName : defaultTheme];

  const hasOptions = options !== undefined;
  const brideShort = truncateDisplay(
    hasOptions ? options.brideShort?.trim() || "Mempelai Wanita" : brideNickname,
    36
  );
  const groomShort = truncateDisplay(
    hasOptions ? options.groomShort?.trim() || "Mempelai Pria" : groomFirstName,
    36
  );
  const displayDate = truncateDisplay(
    hasOptions ? options.displayDate?.trim() || "" : invitation.wedding.displayDate,
    48
  );

  const [bodyFont, coverDataUri] = await Promise.all([
    loadFont("fonts/DMSans-Regular.ttf"),
    options?.preloadedCoverDataUri
      ? Promise.resolve(options.preloadedCoverDataUri)
      : fetchAllowedCoverDataUri(options?.coverImageUrl, options?.coverObjectPosition),
  ]);

  const fonts = bodyFont
    ? [
        {
          name: "DM Sans",
          data: bodyFont,
          style: "normal" as const,
          weight: 400 as const,
        },
      ]
    : [];

  const bodyFamily = bodyFont ? "DM Sans" : "sans-serif";
  const hasPhoto = Boolean(coverDataUri);
  const coupleLabel = `${brideShort} & ${groomShort}`;
  const nameSize = resolveCoupleNameFontSize(coupleLabel, hasPhoto);
  const ampSize = Math.round(nameSize * 0.78);
  const guestSize = resolveGuestNameFontSize(guestName, hasPhoto);
  const format = options?.format ?? "png";

  const imageResponse = new ImageResponse(
    hasPhoto ? (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "row",
          backgroundColor: theme.bgPrimary,
          position: "relative",
          fontFamily: bodyFamily,
        }}
      >
        {/* Left: Face-safe cropped couple cover photo */}
        <div
          style={{
            width: OG_PHOTO_PANEL.width,
            height: OG_PHOTO_PANEL.height,
            display: "flex",
            position: "relative",
            overflow: "hidden",
            backgroundColor: theme.bgSecondary,
            borderRight: `3px solid ${theme.accentMuted}`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverDataUri!}
            alt=""
            width={OG_PHOTO_PANEL.width}
            height={OG_PHOTO_PANEL.height}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        </div>

        {/* Right: Readable couple names, date, and guest */}
        <div
          style={{
            width: OG_SIZE.width - OG_PHOTO_PANEL.width,
            height: OG_SIZE.height,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "flex-start",
            padding: "56px 64px",
            position: "relative",
            backgroundColor: theme.bgPrimary,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 32,
              right: 32,
              width: 56,
              height: 56,
              borderTop: `3px solid ${theme.accent}`,
              borderRight: `3px solid ${theme.accent}`,
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 32,
              right: 32,
              width: 56,
              height: 56,
              borderBottom: `3px solid ${theme.accent}`,
              borderRight: `3px solid ${theme.accent}`,
            }}
          />

          <div
            style={{
              fontSize: 18,
              letterSpacing: 5,
              textTransform: "uppercase",
              color: theme.textTertiary,
              marginBottom: 22,
              display: "flex",
              fontFamily: bodyFamily,
            }}
          >
            Undangan Pernikahan
          </div>

          <div
            style={{
              fontSize: nameSize,
              color: theme.textPrimary,
              fontFamily: bodyFamily,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "baseline",
              lineHeight: 1.12,
              maxWidth: 572,
              letterSpacing: -1,
            }}
          >
            <span>{brideShort}</span>
            <span
              style={{
                color: theme.accent,
                fontSize: ampSize,
                marginLeft: 16,
                marginRight: 16,
                fontFamily: bodyFamily,
              }}
            >
              &amp;
            </span>
            <span>{groomShort}</span>
          </div>

          <div
            style={{
              width: 84,
              height: 3,
              backgroundColor: theme.accent,
              marginTop: 28,
              marginBottom: 22,
              display: "flex",
            }}
          />

          {displayDate ? (
            <div
              style={{
                fontSize: 28,
                color: theme.textSecondary,
                letterSpacing: 0.4,
                display: "flex",
                fontFamily: bodyFamily,
              }}
            >
              {displayDate}
            </div>
          ) : null}

          {showGuest ? (
            <div
              style={{
                marginTop: 40,
                paddingTop: 24,
                borderTop: `1px solid ${theme.border}`,
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                width: "100%",
                maxWidth: 572,
              }}
            >
              <div
                style={{
                  fontSize: 16,
                  letterSpacing: 4,
                  textTransform: "uppercase",
                  color: theme.textTertiary,
                  marginBottom: 8,
                  display: "flex",
                  fontFamily: bodyFamily,
                }}
              >
                Kepada
              </div>
              <div
                style={{
                  fontSize: guestSize,
                  color: theme.textPrimary,
                  display: "flex",
                  flexWrap: "wrap",
                  lineHeight: 1.2,
                  fontFamily: bodyFamily,
                  maxWidth: 572,
                }}
              >
                {guestName}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    ) : (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "56px 96px",
          backgroundColor: theme.bgPrimary,
          position: "relative",
          fontFamily: bodyFamily,
          textAlign: "center",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 36,
            left: 36,
            width: 72,
            height: 72,
            borderTop: `3px solid ${theme.accent}`,
            borderLeft: `3px solid ${theme.accent}`,
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 36,
            right: 36,
            width: 72,
            height: 72,
            borderBottom: `3px solid ${theme.accent}`,
            borderRight: `3px solid ${theme.accent}`,
          }}
        />

        <div
          style={{
            fontSize: 22,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: theme.textTertiary,
            marginBottom: 24,
            display: "flex",
            fontFamily: bodyFamily,
          }}
        >
          Undangan Pernikahan
        </div>

        <div
          style={{
            fontSize: nameSize,
            color: theme.textPrimary,
            fontFamily: bodyFamily,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "baseline",
            lineHeight: 1.12,
            maxWidth: 980,
            letterSpacing: -1,
          }}
        >
          <span>{brideShort}</span>
          <span
            style={{
              color: theme.accent,
              fontSize: ampSize,
              marginLeft: 20,
              marginRight: 20,
              fontFamily: bodyFamily,
            }}
          >
            &amp;
          </span>
          <span>{groomShort}</span>
        </div>

        <div
          style={{
            width: 108,
            height: 3,
            backgroundColor: theme.accent,
            marginTop: 32,
            marginBottom: 24,
            display: "flex",
          }}
        />

        {displayDate ? (
          <div
            style={{
              fontSize: 32,
              color: theme.textSecondary,
              letterSpacing: 0.6,
              display: "flex",
              fontFamily: bodyFamily,
            }}
          >
            {displayDate}
          </div>
        ) : null}

        {showGuest ? (
          <div
            style={{
              marginTop: 36,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              maxWidth: 920,
            }}
          >
            <div
              style={{
                fontSize: 18,
                letterSpacing: 5,
                textTransform: "uppercase",
                color: theme.textTertiary,
                marginBottom: 10,
                display: "flex",
                fontFamily: bodyFamily,
              }}
            >
              Kepada
            </div>
            <div
              style={{
                fontSize: guestSize,
                color: theme.textPrimary,
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                lineHeight: 1.18,
                fontFamily: bodyFamily,
                textAlign: "center",
              }}
            >
              {guestName}
            </div>
          </div>
        ) : null}
      </div>
    ),
    {
      ...OG_SIZE,
      fonts,
    }
  );

  return encodeImageResponse(imageResponse, format);
}
