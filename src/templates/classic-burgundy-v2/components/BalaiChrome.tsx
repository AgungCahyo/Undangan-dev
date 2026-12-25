"use client";

import {
  Camera,
  Disc3,
  Gamepad2,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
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
import { BalaiKawungRule } from "./BalaiMotifs";

export function BalaiFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedCoupleLabel = coupleLabel.trim() || "Undangan Pernikahan";
  return (
    <footer
      data-kn-template-component="burgundy-footer"
      className="relative bk-surface-silk pt-8 pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:pb-36 text-center"
    >
      <div className="bk-inner space-y-3 px-4">
        <BalaiKawungRule tone="gold" className="mx-auto max-w-xs" />
        <p className="bk-font-accent text-xs tracking-[0.16em] text-[#d7c5af]">
          &copy; {year} {resolvedCoupleLabel}
        </p>
        {maker && (
          <p className="font-body text-sm italic text-[#d7c5af]/85">
            Balai Keraton ·{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#c8a25a] hover:underline"
              >
                {maker.name}
              </a>
            ) : (
              <span>{maker.name}</span>
            )}
          </p>
        )}
      </div>
    </footer>
  );
}

const POSITIONS = {
  "floating-bar": "",
  "bottom-left":
    "fixed left-3 md:left-6 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "bottom-right":
    "fixed right-3 md:right-6 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "top-right":
    "fixed right-3 md:right-6 top-[calc(var(--kn-preview-header-h,0px)+max(1rem,env(safe-area-inset-top)))] z-40",
} as const;

export function BalaiMusicWidget() {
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
      <div className="fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-24 z-40 flex justify-center pointer-events-none px-3">
        <div className="pointer-events-auto inline-flex items-center max-w-[calc(100vw-1.5rem)] gap-1.5 border border-[#c8a25a]/60 bg-[#260c11] text-[#f5ecdf] px-3 py-1.5 shadow-lg">
          <button
            type="button"
            onClick={toggleMusic}
            className="inline-flex items-center gap-2 bk-font-accent text-xs tracking-[0.12em] text-[#f5ecdf] min-h-[40px] min-w-0 cursor-pointer"
          >
            <Play size={14} className="text-[#c8a25a] shrink-0" />
            <span className="truncate max-w-[180px] sm:max-w-[260px]">
              Putar Musik · {trackTitle}
            </span>
          </button>
          <button
            type="button"
            onClick={dismissAutoplayPrompt}
            aria-label="Tutup pengingat musik"
            className="min-h-[40px] min-w-[36px] inline-flex items-center justify-center text-[#d7c5af] shrink-0 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  const posClass = POSITIONS[playerPosition];

  if (playerStyle === "minimal" || playerStyle === "vinyl") {
    return (
      <div
        data-kn-template-component="burgundy-music-widget"
        className={`${posClass} pointer-events-auto`}
      >
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2.5 min-h-[44px] px-4 py-2 border border-[#c8a25a]/60 bg-[#260c11] text-[#f5ecdf] shadow-md cursor-pointer"
        >
          {playerStyle === "vinyl" ? (
            <Disc3
              size={16}
              className={isPlaying ? "animate-[spin_5s_linear_infinite]" : ""}
            />
          ) : isPlaying ? (
            <Pause size={14} className="text-[#c8a25a]" />
          ) : (
            <Play size={14} className="text-[#c8a25a]" />
          )}
          <span className="bk-font-accent text-xs max-w-[140px] truncate">
            {trackTitle}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-kn-template-component="burgundy-music-widget"
      className={`${posClass} pointer-events-auto w-[min(17.5rem,calc(100vw-1.5rem))] border border-[#c8a25a]/50 bg-[#260c11] text-[#f5ecdf] shadow-xl`}
      role="region"
      aria-label={`Pemutar musik ${trackTitle}`}
    >
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleMusic}
            aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
            aria-pressed={isPlaying}
            className="w-10 h-10 shrink-0 flex items-center justify-center bg-[#c8a25a] text-[#260c11] cursor-pointer"
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Music size={11} className="text-[#c8a25a] shrink-0" />
              <p className="font-display text-xs truncate">{trackTitle}</p>
            </div>
            <p className="font-body text-xs italic text-[#d7c5af] truncate">
              {artist}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLiveVolume(volume > 0 ? 0 : 0.75)}
            aria-label={volume === 0 ? "Nyalakan suara" : "Bisukan suara"}
            className="p-2 text-[#d7c5af] cursor-pointer"
          >
            {volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>
        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={duration > 0 ? Math.floor(duration) : 100}
            value={Math.min(
              Math.floor(currentTime),
              duration > 0 ? Math.floor(duration) : 100
            )}
            onChange={(e) => seekTo(Number(e.target.value))}
            aria-label="Posisi pemutaran lagu"
            className="w-full accent-[#c8a25a] h-1.5 cursor-pointer"
          />
          <div className="flex justify-between font-body text-[11px] text-[#d7c5af] bk-tabular">
            <span>{formatSecondsMmSs(currentTime)}</span>
            <span>{duration > 0 ? formatSecondsMmSs(duration) : "--:--"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BalaiFloatingBar({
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
      data-kn-template-component="burgundy-floating-bar"
      className="fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:bottom-8 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        className="relative pointer-events-auto flex items-center max-w-full border border-[#c8a25a]/60 bg-[#260c11]/95 text-[#f5ecdf] backdrop-blur-md shadow-xl"
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          theme={{
            panelBg: "#260c11",
            panelText: "#f5ecdf",
            panelMuted: "#d4c3b3",
            borderColor: "#c8a25a",
            accentColor: "#c8a25a",
            onAccentColor: "#260c11",
            radius: "0px",
          }}
        />
        <span aria-hidden="true" className="w-px h-5 bg-[#c8a25a]/30" />
        <AutoScroll enabled />
        {showMusicButton && (
          <>
            <span aria-hidden="true" className="w-px h-5 bg-[#c8a25a]/30" />
            <MusicPlayer />
          </>
        )}
        {showThemeMenu && (
          <>
            <span aria-hidden="true" className="w-px h-5 bg-[#c8a25a]/30" />
            <ThemeMenuButton />
          </>
        )}
        {showGameButton && (
          <>
            <span aria-hidden="true" className="w-px h-5 bg-[#c8a25a]/30" />
            <button
              type="button"
              onClick={scrollToGameSection}
              aria-label="Ke permainan Catch the Love"
              className={`${BAR_BUTTON} text-[#f5ecdf]`}
            >
              <Gamepad2 size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
        {showPhotoBooth && (
          <>
            <span aria-hidden="true" className="w-px h-5 bg-[#c8a25a]/30" />
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT))
              }
              aria-label="Buka Photo Booth"
              className="w-12 h-11 md:w-14 md:h-12 flex items-center justify-center bg-[#c8a25a] text-[#260c11] cursor-pointer"
            >
              <Camera size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
