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
import { scrollToGameSection, useMusicWidgetAudioProgress } from "@/src/templates/shared/hooks";
import { FloatingBarNavButton } from "@/src/templates/shared/FloatingBarNav";

export function MinimalFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedCoupleLabel = coupleLabel.trim() || "Undangan Pernikahan";
  return (
    <footer
      data-kn-template-component="minimal-footer"
      className="bg-[#F4EFE5] pt-8 pb-[calc(6.25rem+env(safe-area-inset-bottom))] md:pb-28 border-t border-[#8A806F]/22 text-center"
    >
      <div className="section-inner flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-body text-[#797265] tracking-[0.06em]">
        <p className="font-display text-sm text-[#34352E]">&copy; {year} {resolvedCoupleLabel}</p>
        {maker && (
          <p>
            Dipersembahkan bersama{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#34352E] underline underline-offset-4 hover:text-[#8A806F] transition-colors"
              >
                {maker.name}
              </a>
            ) : (
              <span className="text-[#34352E]">{maker.name}</span>
            )}
          </p>
        )}
      </div>
    </footer>
  );
}

const POSITIONS = {
  "floating-bar": "",
  "bottom-left": "fixed left-3 md:left-6 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "bottom-right": "fixed right-3 md:right-6 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "top-right": "fixed right-3 md:right-6 top-[calc(var(--kn-preview-header-h,0px)+max(0.75rem,env(safe-area-inset-top)))] z-40",
} as const;

export function MinimalMusicWidget() {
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
      <div className="fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-24 z-40 flex justify-center pointer-events-none px-3">
        <div className="pointer-events-auto inline-flex items-center gap-1 max-w-[calc(100vw-1.5rem)] rounded-full border border-[#8A806F]/38 bg-[#FCFBF7]/95 backdrop-blur-md pl-4 pr-1.5 py-1 shadow-md">
          <button
            type="button"
            onClick={toggleMusic}
            className="inline-flex items-center gap-2 font-body text-xs tracking-[0.06em] text-[#34352E] min-h-[44px] min-w-0 cursor-pointer"
          >
            <Play size={14} className="shrink-0 text-[#8A806F]" />
            <span className="truncate">Putar · {trackTitle}</span>
          </button>
          <button
            type="button"
            onClick={dismissAutoplayPrompt}
            aria-label="Tutup pengingat musik"
            className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center text-[#8A806F] cursor-pointer"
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
      <div data-kn-template-component="minimal-music-widget" className={`${posClass} pointer-events-auto`}>
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2.5 min-h-[44px] px-4 py-2 rounded-full border border-[#8A806F]/40 bg-[#FCFBF7]/94 text-[#34352E] backdrop-blur-md shadow-sm cursor-pointer"
        >
          {playerStyle === "vinyl" ? (
            <Disc3 size={16} className={`text-[#8A806F] ${isPlaying ? "animate-[spin_6s_linear_infinite]" : ""}`} />
          ) : isPlaying ? (
            <Pause size={14} className="text-[#8A806F]" />
          ) : (
            <Play size={14} className="text-[#8A806F]" />
          )}
          <span className="font-display text-sm max-w-[140px] truncate">{trackTitle}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-kn-template-component="minimal-music-widget"
      className={`${posClass} pointer-events-auto w-[min(17.5rem,calc(100vw-1.5rem))] rounded-2xl border border-[#8A806F]/32 bg-[#FCFBF7]/95 backdrop-blur-md p-3 space-y-2 shadow-md`}
      role="region"
      aria-label={`Pemutar musik ${trackTitle}`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center bg-[#34352E] text-[#FAF8F2] cursor-pointer"
        >
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Music size={11} className="text-[#8A806F] shrink-0" />
            <p className="font-display text-sm text-[#34352E] truncate">{trackTitle}</p>
          </div>
          <p className="font-body text-[11px] text-[#797265] truncate">{artist}</p>
        </div>
        <button
          type="button"
          onClick={() => setLiveVolume(volume > 0 ? 0 : 0.75)}
          aria-label={volume === 0 ? "Nyalakan suara" : "Bisukan suara"}
          className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center text-[#59554B] cursor-pointer"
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
          className="w-full accent-[#8A806F] h-1.5 cursor-pointer"
        />
        <div className="flex justify-between font-body text-[11px] text-[#797265] tabular-nums">
          <span>{formatSecondsMmSs(currentTime)}</span>
          <span>{duration > 0 ? formatSecondsMmSs(duration) : "--:--"}</span>
        </div>
      </div>
    </div>
  );
}

export function MinimalFloatingBar({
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
      data-kn-template-component="minimal-floating-bar"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] md:bottom-8 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        role="toolbar"
        aria-label="Kontrol undangan"
        className="relative pointer-events-auto flex items-center max-w-full rounded-full overflow-hidden border border-[#8A806F]/38 bg-[#FCFBF7]/94 text-[#34352E] backdrop-blur-md shadow-[0_14px_34px_-18px_rgba(52,53,46,0.34)]"
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          theme={{
            panelBg: "#FCFBF7",
            panelText: "#34352E",
            panelMuted: "#797265",
            borderColor: "rgba(138, 128, 111, 0.3)",
            accentColor: "#34352E",
            onAccentColor: "#FAF8F2",
            radius: "16px",
          }}
        />
        <span aria-hidden className="w-px h-5 bg-[#8A806F]/25" />
        <AutoScroll enabled />
        {showMusicButton && (
          <>
            <span aria-hidden className="w-px h-5 bg-[#8A806F]/25" />
            <MusicPlayer />
          </>
        )}
        {showThemeMenu && (
          <>
            <span aria-hidden className="w-px h-5 bg-[#8A806F]/25" />
            <ThemeMenuButton />
          </>
        )}
        {showGameButton && (
          <>
            <span aria-hidden className="w-px h-5 bg-[#8A806F]/25" />
            <button
              type="button"
              onClick={scrollToGameSection}
              aria-label="Ke permainan Catch the Love"
              className={BAR_BUTTON}
            >
              <Gamepad2 size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
        {showPhotoBooth && (
          <>
            <span aria-hidden className="w-px h-5 bg-[#8A806F]/25" />
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT))}
              aria-label="Buka Photo Booth"
              className="w-11 h-11 md:w-14 md:h-12 min-w-[44px] min-h-[44px] flex items-center justify-center bg-[#34352E] text-[#FAF8F2] hover:bg-[#494A40] transition-colors cursor-pointer"
            >
              <Camera size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
