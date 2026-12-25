"use client";

import { Camera, Disc3, Gamepad2, Music, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { AutoScroll } from "@/src/components/AutoScroll";
import { MusicPlayer } from "@/src/components/MusicPlayer";
import { ThemeMenuButton } from "@/src/components/ThemeSwitcher";
import { BAR_BUTTON, OPEN_PHOTOBOOTH_EVENT } from "@/src/lib/floating-bar";
import { formatSecondsMmSs } from "@/src/modules/invitations/music-library";
import type {
  TemplateFloatingBarProps,
  TemplateFooterProps,
} from "@/src/templates/shared/contracts";
import {
  scrollToGameSection,
  useMusicWidgetAudioProgress,
} from "@/src/templates/shared/hooks";
import { FloatingBarNavButton } from "@/src/templates/shared/FloatingBarNav";
import { SignatureV2EngravedDivider } from "./SignatureV2Motifs";

export function SignatureV2Footer({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedCoupleLabel = coupleLabel.trim() || "Undangan Pernikahan";

  return (
    <footer
      data-kn-template-component="signature-footer"
      className="bg-[#151311] text-[#e8dfd0] border-t border-[#d2b47c]/22 pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pt-10 md:pb-28 px-4"
    >
      <div className="max-w-3xl mx-auto space-y-5">
        <SignatureV2EngravedDivider tone="ivory" className="max-w-sm mx-auto" />

        <p className="text-center text-[#c7bba6] text-xs font-body tracking-[0.06em] leading-relaxed [overflow-wrap:anywhere]">
          &copy; {year} {resolvedCoupleLabel}. Seluruh hak cipta dilindungi.
        </p>

        {maker ? (
          <p className="text-center text-[#b3a692] text-xs font-body tracking-[0.05em] [overflow-wrap:anywhere]">
            Edisi stationery oleh{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#d2b47c] hover:text-[#f7f1e6] transition-colors underline underline-offset-4 decoration-[#d2b47c]/45"
              >
                {maker.name}
              </a>
            ) : (
              <span className="text-[#d2b47c]">{maker.name}</span>
            )}
          </p>
        ) : null}
      </div>
    </footer>
  );
}

const POSITION_CLASSES = {
  "floating-bar": "",
  "bottom-left":
    "fixed left-3 md:left-6 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "bottom-right":
    "fixed right-3 md:right-6 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "top-right":
    "fixed right-3 md:right-6 top-[calc(var(--kn-preview-header-h,0px)+max(1rem,env(safe-area-inset-top)))] z-40",
} as const;

export function SignatureV2MusicWidget() {
  const {
    hasAudio,
    isPlaying,
    autoplayBlocked,
    dismissAutoplayPrompt,
    toggleMusic,
    seekTo,
    volume,
    setLiveVolume,
    trackTitle,
    artist,
    playerStyle,
    playerPosition,
    currentTime,
    duration,
  } = useMusicWidgetAudioProgress();

  if (!hasAudio) return null;

  if (playerPosition === "floating-bar" || playerStyle === "hidden") {
    if (!autoplayBlocked || isPlaying) return null;
    return (
      <div
        data-kn-template-component="signature-music-widget"
        className="fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-24 z-40 flex justify-center pointer-events-none px-3"
      >
        <div className="pointer-events-auto inline-flex items-center max-w-[calc(100vw-1.5rem)] gap-1 border border-[#d2b47c]/45 bg-[#151311]/95 text-[#f7f1e6] px-2.5 py-1 shadow-xl">
          <button
            type="button"
            onClick={toggleMusic}
            className="inline-flex items-center gap-2 font-body text-xs font-medium text-[#f7f1e6] hover:text-[#d2b47c] min-h-[44px] px-1 min-w-0 cursor-pointer"
          >
            <Play size={14} className="text-[#d2b47c] shrink-0" />
            <span className="truncate max-w-[190px] sm:max-w-[260px]">
              Putar Musik · {trackTitle}
            </span>
          </button>
          <button
            type="button"
            onClick={dismissAutoplayPrompt}
            aria-label="Tutup pengingat musik"
            className="min-h-[44px] min-w-[40px] inline-flex items-center justify-center text-[#cbbda4] hover:text-[#f7f1e6] shrink-0 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  const posClass = POSITION_CLASSES[playerPosition];

  if (playerStyle === "minimal") {
    return (
      <div
        data-kn-template-component="signature-music-widget"
        className={`${posClass} pointer-events-auto`}
      >
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 border border-[#d2b47c]/45 bg-[#151311]/95 text-[#f7f1e6] shadow-lg hover:border-[#d2b47c] transition-colors whitespace-nowrap cursor-pointer"
        >
          {isPlaying ? (
            <Pause size={15} className="text-[#d2b47c] shrink-0" />
          ) : (
            <Play size={15} className="text-[#d2b47c] shrink-0" />
          )}
          <span className="font-body text-xs tracking-wide max-w-[140px] truncate">
            {isPlaying ? trackTitle : autoplayBlocked ? `Putar · ${trackTitle}` : "Putar Musik"}
          </span>
        </button>
      </div>
    );
  }

  if (playerStyle === "vinyl") {
    return (
      <div
        data-kn-template-component="signature-music-widget"
        className={`${posClass} pointer-events-auto`}
      >
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2.5 min-h-[44px] pl-2 pr-3.5 py-1.5 border border-[#d2b47c]/45 bg-[#151311]/95 text-[#f7f1e6] shadow-lg hover:border-[#d2b47c] transition-colors cursor-pointer"
        >
          <span className="w-8 h-8 border border-[#d2b47c]/45 bg-[#221e1a] text-[#d2b47c] flex items-center justify-center shrink-0">
            <Disc3
              size={18}
              className={isPlaying ? "animate-[spin_5s_linear_infinite]" : ""}
            />
          </span>
          <span className="text-left min-w-0 max-w-[130px]">
            <span className="block font-body text-[11px] font-medium truncate">
              {trackTitle}
            </span>
            <span className="block font-body text-[10px] text-[#cbbda4] truncate">
              {isPlaying ? "Sedang diputar · Jeda" : "Ketuk untuk putar"}
            </span>
          </span>
          {isPlaying ? (
            <Pause size={14} className="text-[#d2b47c] shrink-0" />
          ) : (
            <Play size={14} className="text-[#d2b47c] shrink-0" />
          )}
        </button>
      </div>
    );
  }

  const safeMax = duration > 0 ? duration : 100;
  const pct = Math.min(100, Math.max(0, (currentTime / safeMax) * 100));

  return (
    <div
      data-kn-template-component="signature-music-widget"
      className={`${posClass} pointer-events-auto w-[min(17.5rem,calc(100vw-1.5rem))] border border-[#d2b47c]/45 bg-[#151311]/95 text-[#f7f1e6] shadow-xl p-3 space-y-2`}
      role="region"
      aria-label={`Pemutar musik ${trackTitle}`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="w-10 h-10 shrink-0 flex items-center justify-center bg-[#d2b47c] text-[#151311] hover:bg-[#e1c693] transition cursor-pointer"
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Music size={11} className="text-[#d2b47c] shrink-0" />
            <p className="font-body text-xs font-medium text-[#f7f1e6] truncate">
              {trackTitle}
            </p>
          </div>
          <p className="font-body text-[10px] text-[#cbbda4] truncate">{artist}</p>
        </div>

        <button
          type="button"
          onClick={() => setLiveVolume(volume > 0 ? 0 : 0.75)}
          aria-label={volume === 0 ? "Nyalakan suara" : "Bisukan suara"}
          className="p-2 text-[#d2b47c] hover:text-[#f7f1e6] cursor-pointer"
        >
          {volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
      </div>

      <div className="space-y-1">
        <input
          type="range"
          min={0}
          max={duration > 0 ? Math.floor(duration) : 100}
          value={Math.min(Math.floor(currentTime), duration > 0 ? Math.floor(duration) : 100)}
          onChange={(e) => seekTo(Number(e.target.value))}
          aria-label="Posisi pemutaran lagu"
          className="w-full accent-[#d2b47c] h-1.5 cursor-pointer"
          style={{ backgroundSize: `${pct}% 100%` }}
        />
        <div className="flex items-center justify-between font-body text-[10px] text-[#cbbda4] cs2-tabular">
          <span>{formatSecondsMmSs(currentTime)}</span>
          <span>{duration > 0 ? formatSecondsMmSs(duration) : "--:--"}</span>
        </div>
      </div>
    </div>
  );
}

export function SignatureV2FloatingBar({
  showThemeMenu = true,
  showGameButton = true,
  showPhotoBooth = true,
  showMusicButton = true,
  sections,
  photoWallHref,
  showPhotoWall,
}: TemplateFloatingBarProps) {
  return (
    <div
      data-kn-template-component="signature-floating-bar"
      className="fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:bottom-8 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        className="relative pointer-events-auto flex items-center max-w-full border border-[#d2b47c]/45 bg-[#151311]/95 text-[#f7f1e6] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.5)]"
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          theme={{
            panelBg: "#151311",
            panelText: "#f7f1e6",
            panelMuted: "#cbbda4",
            borderColor: "#d2b47c",
            accentColor: "#d2b47c",
            onAccentColor: "#151311",
            radius: "0px",
          }}
        />
        <span aria-hidden className="w-px h-5 bg-[#d2b47c]/28" />
        <AutoScroll enabled />
        {showMusicButton ? (
          <>
            <span aria-hidden className="w-px h-5 bg-[#d2b47c]/28" />
            <MusicPlayer />
          </>
        ) : null}
        {showThemeMenu ? (
          <>
            <span aria-hidden className="w-px h-5 bg-[#d2b47c]/28" />
            <ThemeMenuButton />
          </>
        ) : null}
        {showGameButton ? (
          <>
            <span aria-hidden className="w-px h-5 bg-[#d2b47c]/28" />
            <button
              type="button"
              onClick={scrollToGameSection}
              aria-label="Ke permainan Catch the Love"
              className={BAR_BUTTON}
            >
              <Gamepad2 size={18} strokeWidth={1.5} />
            </button>
          </>
        ) : null}
        {showPhotoBooth ? (
          <>
            <span aria-hidden className="w-px h-5 bg-[#d2b47c]/28" />
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT))}
              aria-label="Buka Photo Booth"
              className="w-12 h-11 md:w-14 md:h-12 flex items-center justify-center bg-[#d2b47c] text-[#151311] hover:bg-[#e1c693] transition duration-300 cursor-pointer"
            >
              <Camera size={18} strokeWidth={1.5} />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
