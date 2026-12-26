import type { CSSProperties } from "react";
import { themes, type ThemeName } from "@/src/data/theme";
import {
  TEMPLATE_DESIGN_SYSTEMS,
  isRegisteredTemplateId,
  resolveTemplateDesignSystem,
} from "@/src/templates/registry";
import type { TemplateId } from "@/src/templates/types";

export type PhotoWallSurfacePolarity = "light" | "dark";
export type PhotoWallFrameKind =
  | "hairline"
  | "double-rule"
  | "arch"
  | "poster"
  | "cinema"
  | "sharp-grid"
  | "stationery"
  | "postcard"
  | "polaroid";

export type PhotoWallGalleryCardStyle =
  | "tilted-polaroid"
  | "straight-museum"
  | "sharp-indexed"
  | "poster-ticket"
  | "cinema-still"
  | "soft-rounded"
  | "postcard-stamp";

export type PhotoWallOrnamentKind =
  | "diamond-rule"
  | "double-corner"
  | "botanical-sprig"
  | "cinema-perforation"
  | "poster-burst"
  | "masthead-bar"
  | "wave-dot"
  | "minimal-bar"
  | "wax-dot";

export interface PhotoWallCopy {
  eyebrow: string;
  capturedByLabel: string;
  tagline: string;
  countLabel: string;
  galleryEyebrow: string;
  galleryTitle: string;
  freshBadge: string;
  emptyTitle: string;
  emptySubtitle: string;
  boothCta: string;
  invitationCta: string;
}

export interface PhotoWallTemplateConfig {
  templateId: TemplateId;
  templateVersion: string;
  displayName: string;
  polarity: PhotoWallSurfacePolarity;
  frameKind: PhotoWallFrameKind;
  galleryCardStyle: PhotoWallGalleryCardStyle;
  ornamentKind: PhotoWallOrnamentKind;
  showTilt: boolean;
  showIndexNumbers: boolean;
  /** CSS variables scoped onto the PhotoWall root element */
  cssVars: CSSProperties;
  /** Inline style override for background texture/gradient */
  backgroundStyle: CSSProperties;
  /** Card frame styling tokens */
  spotlightOuterClass: string;
  spotlightInnerClass: string;
  cardClass: string;
  cardActiveClass: string;
  buttonClass: string;
  buttonSecondaryClass: string;
  badgeClass: string;
  lightboxBackdropClass: string;
  lightboxFrameClass: string;
  copy: PhotoWallCopy;
}

interface WallArchetypePreset {
  polarity: PhotoWallSurfacePolarity;
  bg: string;
  surface: string;
  ink: string;
  inkSoft: string;
  inkMuted: string;
  accent: string;
  accentInk: string;
  border: string;
  frameBg: string;
  frameBorder: string;
  overlayTint: string;
  frameKind: PhotoWallFrameKind;
  galleryCardStyle: PhotoWallGalleryCardStyle;
  ornamentKind: PhotoWallOrnamentKind;
  showTilt: boolean;
  showIndexNumbers: boolean;
  backgroundImage?: string;
  copy: Partial<PhotoWallCopy>;
}

const ARCHETYPE_PRESETS: Record<TemplateId, WallArchetypePreset> = {
  "editorial-gold": {
    polarity: "light",
    bg: "#faf8f3",
    surface: "#ffffff",
    ink: "#1f1b17",
    inkSoft: "#574d42",
    inkMuted: "#7d7163",
    accent: "#9e7738",
    accentInk: "#ffffff",
    border: "rgba(158, 119, 56, 0.28)",
    frameBg: "#ffffff",
    frameBorder: "rgba(158, 119, 56, 0.45)",
    overlayTint: "rgba(250, 248, 243, 0.72)",
    frameKind: "hairline",
    galleryCardStyle: "tilted-polaroid",
    ornamentKind: "diamond-rule",
    showTilt: true,
    showIndexNumbers: false,
    copy: {
      eyebrow: "Pernikahan",
      galleryEyebrow: "Arsip Tamu",
      galleryTitle: "Momen Terbaru",
    },
  },
  "botanical-sage": {
    polarity: "light",
    bg: "#f4f6f1",
    surface: "#fcfdfb",
    ink: "#223022",
    inkSoft: "#4e604b",
    inkMuted: "#6f806b",
    accent: "#4d6b47",
    accentInk: "#ffffff",
    border: "rgba(77, 107, 71, 0.26)",
    frameBg: "#fcfdfb",
    frameBorder: "rgba(77, 107, 71, 0.42)",
    overlayTint: "rgba(244, 246, 241, 0.78)",
    frameKind: "arch",
    galleryCardStyle: "soft-rounded",
    ornamentKind: "botanical-sprig",
    showTilt: false,
    showIndexNumbers: false,
    copy: {
      eyebrow: "Rayakan Bersama",
      galleryEyebrow: "Koleksi Herbarium",
      galleryTitle: "Jejak Momen",
      tagline: "Tumbuh dalam kasih,\ndikenang selamanya.",
    },
  },
  "minimal-ivory": {
    polarity: "light",
    bg: "#f7f5f1",
    surface: "#ffffff",
    ink: "#191816",
    inkSoft: "#4f4b45",
    inkMuted: "#746f67",
    accent: "#2d2a26",
    accentInk: "#f7f5f1",
    border: "rgba(25, 24, 22, 0.16)",
    frameBg: "#ffffff",
    frameBorder: "rgba(25, 24, 22, 0.24)",
    overlayTint: "rgba(247, 245, 241, 0.82)",
    frameKind: "sharp-grid",
    galleryCardStyle: "sharp-indexed",
    ornamentKind: "minimal-bar",
    showTilt: false,
    showIndexNumbers: true,
    copy: {
      eyebrow: "Galeri Pernikahan",
      galleryEyebrow: "Indeks Foto",
      galleryTitle: "Dokumentasi Tamu",
      tagline: "Sederhana dalam rupa,\nhangat dalam kenangan.",
    },
  },
  "rose-terracotta": {
    polarity: "light",
    bg: "#fbf3ee",
    surface: "#fffaf7",
    ink: "#3b231d",
    inkSoft: "#6b473e",
    inkMuted: "#8d685e",
    accent: "#b25f4d",
    accentInk: "#ffffff",
    border: "rgba(178, 95, 77, 0.26)",
    frameBg: "#fffaf7",
    frameBorder: "rgba(178, 95, 77, 0.38)",
    overlayTint: "rgba(251, 243, 238, 0.78)",
    frameKind: "arch",
    galleryCardStyle: "soft-rounded",
    ornamentKind: "diamond-rule",
    showTilt: true,
    showIndexNumbers: false,
    copy: {
      eyebrow: "Kisah Hangat",
      galleryEyebrow: "Dari Lensa Tamu",
      galleryTitle: "Momen Pilihan",
    },
  },
  "coastal-navy": {
    polarity: "dark",
    bg: "#0e1726",
    surface: "#152236",
    ink: "#f3f6fb",
    inkSoft: "#c6d3e5",
    inkMuted: "#8ea2be",
    accent: "#d1b37c",
    accentInk: "#0e1726",
    border: "rgba(209, 179, 124, 0.30)",
    frameBg: "#152236",
    frameBorder: "rgba(209, 179, 124, 0.48)",
    overlayTint: "rgba(14, 23, 38, 0.78)",
    frameKind: "hairline",
    galleryCardStyle: "straight-museum",
    ornamentKind: "wave-dot",
    showTilt: false,
    showIndexNumbers: false,
    copy: {
      eyebrow: "Malam Resepsi",
      galleryEyebrow: "Galeri Malam",
      galleryTitle: "Sorotan Tamu",
    },
  },
  "classic-burgundy": {
    polarity: "dark",
    bg: "#260f16",
    surface: "#341620",
    ink: "#faf2ec",
    inkSoft: "#dec6bc",
    inkMuted: "#b99a92",
    accent: "#d4af73",
    accentInk: "#260f16",
    border: "rgba(212, 175, 115, 0.34)",
    frameBg: "#341620",
    frameBorder: "rgba(212, 175, 115, 0.56)",
    overlayTint: "rgba(38, 15, 22, 0.80)",
    frameKind: "double-rule",
    galleryCardStyle: "straight-museum",
    ornamentKind: "double-corner",
    showTilt: false,
    showIndexNumbers: false,
    copy: {
      eyebrow: "Balai Pernikahan",
      galleryEyebrow: "Galeri Kehormatan",
      galleryTitle: "Potret Tamu",
    },
  },
  "classic-signature": {
    polarity: "light",
    bg: "#f7f1e6",
    surface: "#fdfaf3",
    ink: "#26201a",
    inkSoft: "#5b4f43",
    inkMuted: "#7f7263",
    accent: "#8f6f44",
    accentInk: "#fdfaf3",
    border: "rgba(143, 111, 68, 0.28)",
    frameBg: "#fffdf9",
    frameBorder: "rgba(143, 111, 68, 0.42)",
    overlayTint: "rgba(247, 241, 230, 0.78)",
    frameKind: "stationery",
    galleryCardStyle: "tilted-polaroid",
    ornamentKind: "wax-dot",
    showTilt: true,
    showIndexNumbers: false,
    copy: {
      eyebrow: "Pernikahan",
      galleryEyebrow: "Tanda Kenangan",
      galleryTitle: "Album Bersama",
    },
  },
  "the-heritage": {
    polarity: "light",
    bg: "#efe6d5",
    surface: "#faf5eb",
    ink: "#2b1f18",
    inkSoft: "#594538",
    inkMuted: "#7d6859",
    accent: "#8a6a3e",
    accentInk: "#faf5eb",
    border: "rgba(138, 106, 62, 0.32)",
    frameBg: "#faf5eb",
    frameBorder: "rgba(138, 106, 62, 0.55)",
    overlayTint: "rgba(239, 230, 213, 0.84)",
    frameKind: "double-rule",
    galleryCardStyle: "straight-museum",
    ornamentKind: "double-corner",
    showTilt: false,
    showIndexNumbers: false,
    backgroundImage:
      "radial-gradient(circle at 50% 40%, rgba(255,250,240,0.65), rgba(214,199,173,0.32) 100%)",
    copy: {
      eyebrow: "Undangan Pernikahan",
      galleryEyebrow: "Lembar Kenangan",
      galleryTitle: "Potret Keluarga & Tamu",
    },
  },
  "the-magazine": {
    polarity: "light",
    bg: "#fcfcfa",
    surface: "#ffffff",
    ink: "#111110",
    inkSoft: "#3e3c37",
    inkMuted: "#66625b",
    accent: "#8f241e",
    accentInk: "#ffffff",
    border: "#1a1918",
    frameBg: "#ffffff",
    frameBorder: "#111110",
    overlayTint: "rgba(252, 252, 250, 0.88)",
    frameKind: "sharp-grid",
    galleryCardStyle: "sharp-indexed",
    ornamentKind: "masthead-bar",
    showTilt: false,
    showIndexNumbers: true,
    copy: {
      eyebrow: "Edisi Khusus",
      galleryEyebrow: "Galeri · Indeks",
      galleryTitle: "Cerita Tamu",
      freshBadge: "Baru Terbit",
    },
  },
  "the-garden": {
    polarity: "light",
    bg: "#f5f6f0",
    surface: "#fcfdf9",
    ink: "#233022",
    inkSoft: "#4f604b",
    inkMuted: "#70816a",
    accent: "#55714c",
    accentInk: "#ffffff",
    border: "rgba(85, 113, 76, 0.28)",
    frameBg: "#fcfdf9",
    frameBorder: "rgba(85, 113, 76, 0.42)",
    overlayTint: "rgba(245, 246, 240, 0.80)",
    frameKind: "arch",
    galleryCardStyle: "soft-rounded",
    ornamentKind: "botanical-sprig",
    showTilt: true,
    showIndexNumbers: false,
    copy: {
      eyebrow: "Taman Kenangan",
      galleryEyebrow: "Spesimen Momen",
      galleryTitle: "Galeri Taman",
    },
  },
  "the-riviera": {
    polarity: "light",
    bg: "#fbf8f1",
    surface: "#ffffff",
    ink: "#163044",
    inkSoft: "#3d586c",
    inkMuted: "#617c91",
    accent: "#1f5a84",
    accentInk: "#ffffff",
    border: "rgba(31, 90, 132, 0.25)",
    frameBg: "#fffef9",
    frameBorder: "rgba(31, 90, 132, 0.45)",
    overlayTint: "rgba(251, 248, 241, 0.82)",
    frameKind: "postcard",
    galleryCardStyle: "postcard-stamp",
    ornamentKind: "wave-dot",
    showTilt: true,
    showIndexNumbers: false,
    copy: {
      eyebrow: "Kartu Pos Pesisir",
      galleryEyebrow: "Koleksi Foto",
      galleryTitle: "Kabar Bahagia",
      freshBadge: "Kiriman Baru",
    },
  },
  "the-letter": {
    polarity: "light",
    bg: "#f7f1e7",
    surface: "#fffdf9",
    ink: "#2d231b",
    inkSoft: "#5e4e42",
    inkMuted: "#847264",
    accent: "#8c5c42",
    accentInk: "#fffdf9",
    border: "rgba(140, 92, 66, 0.28)",
    frameBg: "#fffdf9",
    frameBorder: "rgba(140, 92, 66, 0.40)",
    overlayTint: "rgba(247, 241, 231, 0.82)",
    frameKind: "stationery",
    galleryCardStyle: "tilted-polaroid",
    ornamentKind: "wax-dot",
    showTilt: true,
    showIndexNumbers: false,
    copy: {
      eyebrow: "Surat Kenangan",
      galleryEyebrow: "Pesan & Potret",
      galleryTitle: "Jejak Sahabat",
    },
  },
  "the-atelier": {
    polarity: "light",
    bg: "#f3f0e8",
    surface: "#fbf9f4",
    ink: "#1c1a17",
    inkSoft: "#514c45",
    inkMuted: "#767067",
    accent: "#8a6d48",
    accentInk: "#fbf9f4",
    border: "rgba(28, 26, 23, 0.18)",
    frameBg: "#fbf9f4",
    frameBorder: "rgba(28, 26, 23, 0.28)",
    overlayTint: "rgba(243, 240, 232, 0.82)",
    frameKind: "sharp-grid",
    galleryCardStyle: "straight-museum",
    ornamentKind: "minimal-bar",
    showTilt: false,
    showIndexNumbers: true,
    copy: {
      eyebrow: "Pameran Foto",
      galleryEyebrow: "Ruang Galeri",
      galleryTitle: "Karya Tamu",
    },
  },
  "the-noir": {
    polarity: "dark",
    bg: "#09070a",
    surface: "#141116",
    ink: "#f6f2ea",
    inkSoft: "#c9c0b2",
    inkMuted: "#8f8578",
    accent: "#d9b980",
    accentInk: "#09070a",
    border: "rgba(217, 185, 128, 0.28)",
    frameBg: "#141116",
    frameBorder: "rgba(217, 185, 128, 0.45)",
    overlayTint: "rgba(9, 7, 10, 0.78)",
    frameKind: "cinema",
    galleryCardStyle: "cinema-still",
    ornamentKind: "cinema-perforation",
    showTilt: false,
    showIndexNumbers: true,
    copy: {
      eyebrow: "Layar Utama",
      galleryEyebrow: "Cuplikan Malam",
      galleryTitle: "Gulungan Momen",
      freshBadge: "Adegan Baru",
      tagline: "Terekam bersama,\nabadi selamanya.",
    },
  },
  "the-celebration": {
    polarity: "light",
    bg: "#fff6e0",
    surface: "#fffdf7",
    ink: "#1c1815",
    inkSoft: "#4a4036",
    inkMuted: "#6c5f52",
    accent: "#e03e1a",
    accentInk: "#fffdf7",
    border: "#1c1815",
    frameBg: "#fffdf7",
    frameBorder: "#1c1815",
    overlayTint: "rgba(255, 246, 224, 0.85)",
    frameKind: "poster",
    galleryCardStyle: "poster-ticket",
    ornamentKind: "poster-burst",
    showTilt: true,
    showIndexNumbers: false,
    copy: {
      eyebrow: "Pesta Besar",
      galleryEyebrow: "Dinding Foto",
      galleryTitle: "Momen Paling Seru",
      freshBadge: "Baru Masuk!",
      tagline: "Kumpul bareng, foto bareng,\nseru selamanya!",
    },
  },
};

const DEFAULT_COPY: PhotoWallCopy = {
  eyebrow: "Pernikahan",
  capturedByLabel: "Diabadikan oleh",
  tagline: "Diabadikan bersama,\ndikenang selamanya.",
  countLabel: "Momen\nTerkumpul",
  galleryEyebrow: "Dibagikan dengan Cinta",
  galleryTitle: "Momen Terbaru",
  freshBadge: "Baru Masuk",
  emptyTitle: "Belum Ada Foto",
  emptySubtitle: "Buka undangan, ambil foto di PhotoBooth, lalu kirim ke layar ini.",
  boothCta: "Buka PhotoBooth",
  invitationCta: "Kembali ke Undangan",
};

function getFrameClasses(preset: WallArchetypePreset) {
  switch (preset.frameKind) {
    case "poster":
      return {
        spotlightOuterClass:
          "rounded-2xl border-2 border-[var(--pw-ink)] bg-[var(--pw-surface)] p-2.5 sm:p-3 shadow-[7px_7px_0_var(--pw-ink)]",
        spotlightInnerClass: "rounded-xl border-2 border-[var(--pw-ink)] bg-black",
        cardClass:
          "rounded-xl border-2 border-[var(--pw-ink)] bg-[var(--pw-frame-bg)] p-1 shadow-[3px_3px_0_var(--pw-ink)]",
        cardActiveClass:
          "ring-2 ring-[var(--pw-accent)] shadow-[5px_5px_0_var(--pw-accent)]",
        buttonClass:
          "rounded-full border-2 border-[var(--pw-ink)] bg-[var(--pw-accent)] text-[var(--pw-accent-ink)] font-semibold shadow-[3px_3px_0_var(--pw-ink)] hover:translate-y-[-1px] active:translate-y-0",
        buttonSecondaryClass:
          "rounded-full border-2 border-[var(--pw-ink)] bg-[var(--pw-surface)] text-[var(--pw-ink)] font-semibold shadow-[3px_3px_0_var(--pw-ink)] hover:bg-[var(--pw-bg)]",
        badgeClass:
          "rounded-full border-2 border-[var(--pw-ink)] bg-[var(--pw-accent)] text-[var(--pw-accent-ink)] font-bold shadow-[2px_2px_0_var(--pw-ink)]",
        lightboxBackdropClass: "bg-[#1c1815]/88",
        lightboxFrameClass:
          "rounded-2xl border-2 border-[var(--pw-ink)] bg-[var(--pw-surface)] p-2 shadow-[8px_8px_0_var(--pw-accent)]",
      };
    case "cinema":
      return {
        spotlightOuterClass:
          "bg-[#0e0b10] border border-[var(--pw-accent)]/45 p-3 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)]",
        spotlightInnerClass: "bg-black border border-[var(--pw-accent)]/25",
        cardClass:
          "bg-[#141116] border border-[var(--pw-accent)]/22 p-1 shadow-[0_10px_28px_rgba(0,0,0,0.45)]",
        cardActiveClass:
          "border-[var(--pw-accent)] ring-1 ring-[var(--pw-accent)] shadow-[0_12px_32px_rgba(0,0,0,0.6)]",
        buttonClass:
          "border border-[var(--pw-accent)] bg-[var(--pw-accent)] text-[var(--pw-accent-ink)] font-medium tracking-[0.08em] uppercase hover:opacity-90",
        buttonSecondaryClass:
          "border border-[var(--pw-accent)]/45 bg-[#141116]/90 text-[var(--pw-ink)] hover:border-[var(--pw-accent)]",
        badgeClass:
          "border border-[var(--pw-accent)]/60 bg-black/75 text-[var(--pw-accent)] backdrop-blur-md",
        lightboxBackdropClass: "bg-[#050406]/95",
        lightboxFrameClass:
          "border border-[var(--pw-accent)]/50 bg-[#0d0b0e] p-2 sm:p-3 shadow-2xl",
      };
    case "arch":
      return {
        spotlightOuterClass:
          "rounded-t-full rounded-b-xl border border-[var(--pw-frame-border)] bg-[var(--pw-surface)]/80 p-2.5 shadow-[0_24px_70px_-30px_rgba(34,48,34,0.28)]",
        spotlightInnerClass: "rounded-t-full rounded-b-lg bg-[var(--pw-ink)]/5",
        cardClass:
          "rounded-t-[1.75rem] rounded-b-md border border-[var(--pw-border)] bg-[var(--pw-frame-bg)] p-1 shadow-[0_6px_18px_rgba(34,48,34,0.08)]",
        cardActiveClass:
          "border-[var(--pw-accent)] ring-1 ring-[var(--pw-accent)] shadow-[0_10px_26px_rgba(34,48,34,0.16)]",
        buttonClass:
          "rounded-full bg-[var(--pw-accent)] text-[var(--pw-accent-ink)] hover:opacity-92",
        buttonSecondaryClass:
          "rounded-full border border-[var(--pw-border)] bg-[var(--pw-surface)] text-[var(--pw-ink)] hover:border-[var(--pw-accent)]",
        badgeClass:
          "rounded-full bg-[var(--pw-surface)]/92 border border-[var(--pw-accent)]/40 text-[var(--pw-accent)] backdrop-blur-sm",
        lightboxBackdropClass: "bg-[#1a2219]/90",
        lightboxFrameClass:
          "rounded-xl border border-[var(--pw-accent)]/40 bg-[var(--pw-surface)] p-2 shadow-2xl",
      };
    case "sharp-grid":
      return {
        spotlightOuterClass:
          "border border-[var(--pw-frame-border)] bg-[var(--pw-surface)] p-2 sm:p-2.5",
        spotlightInnerClass: "bg-[var(--pw-ink)]/5",
        cardClass:
          "border border-[var(--pw-border)]/70 bg-[var(--pw-frame-bg)] p-1",
        cardActiveClass:
          "border-[var(--pw-accent)] ring-1 ring-[var(--pw-accent)]",
        buttonClass:
          "border border-[var(--pw-ink)] bg-[var(--pw-ink)] text-[var(--pw-surface)] uppercase tracking-[0.12em] hover:bg-[var(--pw-accent)] hover:border-[var(--pw-accent)] hover:text-[var(--pw-accent-ink)]",
        buttonSecondaryClass:
          "border border-[var(--pw-border)] bg-[var(--pw-surface)] text-[var(--pw-ink)] hover:border-[var(--pw-accent)]",
        badgeClass:
          "bg-[var(--pw-accent)] text-[var(--pw-accent-ink)] uppercase tracking-[0.14em]",
        lightboxBackdropClass: "bg-[#111110]/94",
        lightboxFrameClass:
          "border border-[var(--pw-border)] bg-[var(--pw-surface)] p-2",
      };
    case "double-rule":
      return {
        spotlightOuterClass:
          "border-2 border-double border-[var(--pw-frame-border)] bg-[var(--pw-surface)] p-2.5 sm:p-3 shadow-[0_24px_72px_-26px_rgba(0,0,0,0.4)]",
        spotlightInnerClass: "border border-[var(--pw-border)] bg-black/10",
        cardClass:
          "border border-[var(--pw-frame-border)]/70 bg-[var(--pw-frame-bg)] p-1",
        cardActiveClass:
          "border-[var(--pw-accent)] ring-1 ring-[var(--pw-accent)] shadow-md",
        buttonClass:
          "border border-[var(--pw-accent)] bg-[var(--pw-accent)] text-[var(--pw-accent-ink)] hover:opacity-90",
        buttonSecondaryClass:
          "border border-[var(--pw-frame-border)] bg-[var(--pw-surface)]/90 text-[var(--pw-ink)] hover:border-[var(--pw-accent)]",
        badgeClass:
          "border border-[var(--pw-accent)]/70 bg-[var(--pw-surface)]/95 text-[var(--pw-accent)]",
        lightboxBackdropClass: "bg-[#160b0f]/94",
        lightboxFrameClass:
          "border-2 border-double border-[var(--pw-accent)]/60 bg-[var(--pw-surface)] p-2 sm:p-3",
      };
    case "postcard":
      return {
        spotlightOuterClass:
          "rounded-lg border border-[var(--pw-frame-border)] bg-[var(--pw-surface)] p-2.5 sm:p-3 shadow-[0_22px_60px_-28px_rgba(22,48,68,0.3)]",
        spotlightInnerClass: "rounded-md border border-[var(--pw-border)] bg-[var(--pw-ink)]/5",
        cardClass:
          "rounded-md border border-[var(--pw-border)] bg-[var(--pw-frame-bg)] p-1.5 pb-2.5 shadow-[0_8px_20px_rgba(22,48,68,0.12)]",
        cardActiveClass:
          "border-[var(--pw-accent)] ring-1 ring-[var(--pw-accent)] shadow-[0_12px_28px_rgba(22,48,68,0.2)]",
        buttonClass:
          "rounded-md bg-[var(--pw-accent)] text-[var(--pw-accent-ink)] hover:opacity-92",
        buttonSecondaryClass:
          "rounded-md border border-[var(--pw-border)] bg-[var(--pw-surface)] text-[var(--pw-ink)] hover:border-[var(--pw-accent)]",
        badgeClass:
          "rounded-sm border border-[var(--pw-accent)]/50 bg-[var(--pw-surface)]/95 text-[var(--pw-accent)]",
        lightboxBackdropClass: "bg-[#10202e]/92",
        lightboxFrameClass:
          "rounded-lg border border-[var(--pw-accent)]/40 bg-[var(--pw-surface)] p-2 shadow-2xl",
      };
    case "stationery":
    case "hairline":
    case "polaroid":
    default:
      return {
        spotlightOuterClass:
          "border border-[var(--pw-frame-border)] bg-[var(--pw-surface)]/90 p-2.5 sm:p-3 shadow-[0_24px_70px_-30px_rgba(31,27,23,0.28)]",
        spotlightInnerClass: "border border-[var(--pw-border)] bg-[var(--pw-ink)]/5",
        cardClass:
          "border border-[var(--pw-border)] bg-[var(--pw-frame-bg)] p-1 pb-2 shadow-[0_6px_18px_rgba(43,37,32,0.1)]",
        cardActiveClass:
          "border-[var(--pw-accent)] ring-1 ring-[var(--pw-accent)] shadow-[0_12px_28px_rgba(43,37,32,0.18)]",
        buttonClass:
          "border border-[var(--pw-accent)] bg-[var(--pw-accent)] text-[var(--pw-accent-ink)] hover:opacity-92",
        buttonSecondaryClass:
          "border border-[var(--pw-border)] bg-[var(--pw-surface)]/95 text-[var(--pw-ink)] hover:border-[var(--pw-accent)]",
        badgeClass:
          "bg-[var(--pw-surface)]/94 border border-[var(--pw-accent)]/45 text-[var(--pw-accent)] backdrop-blur-sm",
        lightboxBackdropClass:
          preset.polarity === "dark" ? "bg-[#090d14]/94" : "bg-[#1c1814]/90",
        lightboxFrameClass:
          "border border-[var(--pw-accent)]/40 bg-[var(--pw-surface)] p-2 shadow-2xl",
      };
  }
}

export function resolvePhotoWallTemplate(input?: {
  templateId?: string | null;
  templateVersion?: string | null;
  themeName?: string | null;
  customFonts?: { display?: string; body?: string } | null;
}): PhotoWallTemplateConfig {
  const rawId = input?.templateId?.trim().toLowerCase() ?? "";
  const templateId: TemplateId = isRegisteredTemplateId(rawId)
    ? rawId
    : input?.themeName
      ? resolveTemplateDesignSystem({
          template: undefined,
          theme: {
            name: input.themeName as ThemeName,
            allowGuestThemeSwitch: false,
          },
        }).id
      : "editorial-gold";

  const designSystem = TEMPLATE_DESIGN_SYSTEMS[templateId];
  const preset = ARCHETYPE_PRESETS[templateId] ?? ARCHETYPE_PRESETS["editorial-gold"];

  // Allow user-chosen theme palette to gently tint accent when matching polarity
  const userPalette =
    input?.themeName && Object.prototype.hasOwnProperty.call(themes, input.themeName)
      ? themes[input.themeName as ThemeName]
      : undefined;

  const displayFont =
    input?.customFonts?.display?.trim() &&
    input.customFonts.display !== "Cormorant Garamond" &&
    input.customFonts.display !== "DM Sans"
      ? input.customFonts.display
      : designSystem.typography.displayFontStack;
  const namesFont = designSystem.typography.namesFontStack ?? displayFont;
  const bodyFont =
    input?.customFonts?.body?.trim() &&
    input.customFonts.body !== "Cormorant Garamond" &&
    input.customFonts.body !== "DM Sans"
      ? input.customFonts.body
      : designSystem.typography.bodyFontStack;

  const accentColor =
    preset.polarity === "light" && userPalette?.accent && templateId === "editorial-gold"
      ? userPalette.accent
      : preset.accent;

  const cssVars = {
    "--pw-bg": preset.bg,
    "--pw-surface": preset.surface,
    "--pw-ink": preset.ink,
    "--pw-ink-soft": preset.inkSoft,
    "--pw-ink-muted": preset.inkMuted,
    "--pw-accent": accentColor,
    "--pw-accent-ink": preset.accentInk,
    "--pw-border": preset.border,
    "--pw-frame-bg": preset.frameBg,
    "--pw-frame-border": preset.frameBorder,
    "--pw-overlay-tint": preset.overlayTint,
    "--pw-font-display": displayFont,
    "--pw-font-names": namesFont,
    "--pw-font-body": bodyFont,
  } as CSSProperties;

  const backgroundStyle: CSSProperties = {
    backgroundColor: preset.bg,
    ...(preset.backgroundImage ? { backgroundImage: preset.backgroundImage } : {}),
  };

  return {
    templateId,
    templateVersion: input?.templateVersion?.trim() || designSystem.version,
    displayName: designSystem.displayName,
    polarity: preset.polarity,
    frameKind: preset.frameKind,
    galleryCardStyle: preset.galleryCardStyle,
    ornamentKind: preset.ornamentKind,
    showTilt: preset.showTilt,
    showIndexNumbers: preset.showIndexNumbers,
    cssVars,
    backgroundStyle,
    ...getFrameClasses(preset),
    copy: {
      ...DEFAULT_COPY,
      ...preset.copy,
    },
  };
}
