"use client";

import { Camera, Disc3, Gamepad2, Music, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { motion } from "motion/react";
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
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { scrollToGameSection, useMusicWidgetAudioProgress } from "@/src/templates/shared/hooks";
import { FloatingBarNavButton } from "@/src/templates/shared/FloatingBarNav";

export function EditorialFooter({
  coupleLabel = invitation.closing.couple,
  maker = invitation.maker,
}: TemplateFooterProps) {
  const year = new Date().getFullYear();
  const resolvedCoupleLabel = coupleLabel.trim() || "Undangan Pernikahan";
  return (
    <footer
      data-kn-template-component="editorial-footer"
      className="bg-[var(--bg-primary)] pt-8 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-28 border-t border-[var(--border-subtle)]"
    >
      <div className="section-inner text-center space-y-2">
        <p className="font-body text-[11px] uppercase tracking-[0.2em] text-[var(--text-tertiary)]">
          &copy; {year} {resolvedCoupleLabel}
        </p>
        {maker && (
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Edisi Digital oleh{" "}
            {maker.url ? (
              <a
                href={maker.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-secondary)] underline underline-offset-2"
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
  "bottom-left": "fixed left-3 md:left-6 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "bottom-right": "fixed right-3 md:right-6 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-40",
  "top-right": "fixed right-3 md:right-6 top-[calc(var(--kn-preview-header-h,0px)+max(0.75rem,env(safe-area-inset-top)))] z-40",
} as const;

export function EditorialMusicWidget() {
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
        <div className="pointer-events-auto inline-flex items-center gap-1 max-w-[calc(100vw-1.5rem)] border border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-md pl-3 pr-1 py-1 shadow-lg">
          <button
            type="button"
            onClick={toggleMusic}
            className="inline-flex items-center gap-2 font-body text-xs text-[var(--text-primary)] min-h-[40px] min-w-0"
          >
            <Play size={14} className="text-[var(--accent)] shrink-0" />
            <span className="truncate">Putar Musik · {trackTitle}</span>
          </button>
          <button
            type="button"
            onClick={dismissAutoplayPrompt}
            aria-label="Tutup pengingat musik"
            className="min-h-[40px] min-w-[40px] shrink-0 inline-flex items-center justify-center text-[var(--text-tertiary)]"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  const posClass = POSITIONS[playerPosition];

  if (playerStyle === "minimal") {
    return (
      <div data-kn-template-component="editorial-music-widget" className={`${posClass} pointer-events-auto`}>
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 border border-[var(--border)] bg-[var(--bg-elevated)]/95 text-[var(--text-primary)] backdrop-blur-md shadow-md"
        >
          {isPlaying ? <Pause size={15} className="text-[var(--accent)]" /> : <Play size={15} className="text-[var(--accent)]" />}
          <span className="font-body text-xs max-w-[140px] truncate">{trackTitle}</span>
        </button>
      </div>
    );
  }

  if (playerStyle === "vinyl") {
    return (
      <div data-kn-template-component="editorial-music-widget" className={`${posClass} pointer-events-auto`}>
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="inline-flex items-center gap-2.5 min-h-[44px] pl-2 pr-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/95 text-[var(--text-primary)] backdrop-blur-md shadow-md"
        >
          <span className="w-8 h-8 rounded-full bg-[var(--text-primary)] text-[var(--bg-primary)] flex items-center justify-center shrink-0">
            <Disc3 size={17} className={isPlaying ? "animate-[spin_5s_linear_infinite]" : ""} />
          </span>
          <span className="text-left max-w-[130px]">
            <span className="block font-body text-[11px] font-medium truncate">{trackTitle}</span>
            <span className="block font-body text-[10px] text-[var(--text-tertiary)] truncate">{artist}</span>
          </span>
          {isPlaying ? <Pause size={14} className="text-[var(--accent)]" /> : <Play size={14} className="text-[var(--accent)]" />}
        </button>
      </div>
    );
  }

  return (
    <div
      data-kn-template-component="editorial-music-widget"
      className={`${posClass} pointer-events-auto w-[min(17.5rem,calc(100vw-1.5rem))] border border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-md shadow-lg p-3 space-y-2`}
      role="region"
      aria-label={`Pemutar musik ${trackTitle}`}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlaying ? `Jeda ${trackTitle}` : `Putar ${trackTitle}`}
          aria-pressed={isPlaying}
          className="w-10 h-10 shrink-0 flex items-center justify-center bg-[var(--accent)] text-[var(--bg-primary)]"
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Music size={11} className="text-[var(--accent)] shrink-0" />
            <p className="font-body text-xs font-medium text-[var(--text-primary)] truncate">{trackTitle}</p>
          </div>
          <p className="font-body text-[10px] text-[var(--text-tertiary)] truncate">{artist}</p>
        </div>
        <button
          type="button"
          onClick={() => setLiveVolume(volume > 0 ? 0 : 0.75)}
          aria-label={volume === 0 ? "Nyalakan suara" : "Bisukan suara"}
          className="min-h-[40px] min-w-[40px] shrink-0 inline-flex items-center justify-center text-[var(--text-secondary)]"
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
          className="w-full accent-[var(--accent)] h-1.5 cursor-pointer"
        />
        <div className="flex justify-between font-body text-[10px] text-[var(--text-tertiary)] tabular-nums">
          <span>{formatSecondsMmSs(currentTime)}</span>
          <span>{duration > 0 ? formatSecondsMmSs(duration) : "--:--"}</span>
        </div>
      </div>
    </div>
  );
}

export function EditorialFloatingBar({
  showThemeMenu = true,
  showGameButton = true,
  showPhotoBooth = true,
  showMusicButton = true,
  sections,
  photoWallHref,
  showPhotoWall,
}: TemplateFloatingBarProps) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";

  return (
    <div
      data-kn-template-component="editorial-floating-bar"
      className="fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:bottom-8 z-40 flex justify-center px-3 pointer-events-none"
    >
      <motion.div
        initial={isEditorMode ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={isEditorMode ? { duration: 0 } : { duration: 0.35, delay: 0.1 }}
        role="toolbar"
        aria-label="Kontrol undangan"
        className="relative pointer-events-auto flex items-center max-w-full border border-[var(--border)] bg-[var(--bg-primary)]/90 text-[var(--text-primary)] backdrop-blur-md shadow-md"
      >
        <FloatingBarNavButton
          sections={sections}
          photoWallHref={photoWallHref}
          showPhotoWall={showPhotoWall}
          showGameButton={showGameButton}
          showPhotoBooth={showPhotoBooth}
          showMusicButton={showMusicButton}
          theme={{
            panelBg: "var(--bg-primary)",
            panelText: "var(--text-primary)",
            panelMuted: "var(--text-tertiary)",
            borderColor: "var(--border)",
            accentColor: "var(--accent)",
            onAccentColor: "var(--bg-primary)",
            radius: "0px",
          }}
        />
        <span aria-hidden className="w-px h-5 bg-[var(--border)]" />
        <AutoScroll enabled />
        {showMusicButton && (
          <>
            <span aria-hidden className="w-px h-5 bg-[var(--border)]" />
            <MusicPlayer />
          </>
        )}
        {showThemeMenu && (
          <>
            <span aria-hidden className="w-px h-5 bg-[var(--border)]" />
            <ThemeMenuButton />
          </>
        )}
        {showGameButton && (
          <>
            <span aria-hidden className="w-px h-5 bg-[var(--border)]" />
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
            <span aria-hidden className="w-px h-5 bg-[var(--border)]" />
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT))}
              aria-label="Buka Photo Booth"
              className="w-11 h-11 md:w-14 md:h-12 min-w-[44px] min-h-[44px] flex items-center justify-center bg-[var(--accent)] text-[var(--bg-primary)] cursor-pointer"
            >
              <Camera size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
}
