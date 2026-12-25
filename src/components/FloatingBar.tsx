"use client";

import { motion } from "motion/react";
import { Camera, Gamepad2 } from "lucide-react";
import { AutoScroll } from "@/src/components/AutoScroll";
import { MusicPlayer } from "@/src/components/MusicPlayer";
import { ThemeMenuButton } from "@/src/components/ThemeSwitcher";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import {
  BAR_BUTTON,
  OPEN_PHOTOBOOTH_EVENT,
  scrollToInvitationTarget,
} from "@/src/lib/floating-bar";
import { FloatingBarNavButton } from "@/src/templates/shared/FloatingBarNav";
import type { TemplateFloatingBarProps } from "@/src/templates/shared/contracts";

function Divider() {
  return <span aria-hidden className="w-px h-5 bg-[var(--border)]" />;
}

export type FloatingBarProps = TemplateFloatingBarProps;

/**
 * Default floating bar for guest controls: navigation drawer · auto-scroll ·
 * music · theme · game · photo booth.
 */
export function FloatingBar({
  showThemeMenu = true,
  showGameButton = true,
  showPhotoBooth = true,
  showMusicButton = true,
  sections,
  photoWallHref,
  showPhotoWall,
}: FloatingBarProps = {}) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";

  return (
    <div
      data-kn-template-component="default-floating-bar"
      className="fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:bottom-8 z-40 flex justify-center px-3 pointer-events-none"
    >
      <motion.div
        initial={isEditorMode ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          isEditorMode
            ? { duration: 0 }
            : { duration: 0.6, delay: 0.4, ease: [0.25, 0.1, 0.25, 1] }
        }
        role="toolbar"
        aria-label="Kontrol undangan"
        className="relative pointer-events-auto flex items-center max-w-full border border-[var(--border)] bg-[var(--bg-primary)]/95 text-[var(--text-primary)] backdrop-blur-md shadow-[0_12px_30px_-14px_rgba(0,0,0,0.35)]"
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
        <Divider />
        <AutoScroll enabled />
        {showMusicButton && (
          <>
            <Divider />
            <MusicPlayer />
          </>
        )}
        {showThemeMenu && (
          <>
            <Divider />
            <ThemeMenuButton />
          </>
        )}
        {showGameButton && (
          <>
            <Divider />
            <button
              type="button"
              onClick={(e) =>
                scrollToInvitationTarget("game", e.currentTarget, { center: true })
              }
              aria-label="Ke permainan Catch the Love"
              className={BAR_BUTTON}
            >
              <Gamepad2 size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
        {showPhotoBooth && (
          <>
            <Divider />
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(OPEN_PHOTOBOOTH_EVENT))}
              aria-label="Buka Photo Booth"
              className="w-11 h-11 md:w-12 md:h-12 min-w-[44px] min-h-[44px] flex items-center justify-center bg-[var(--accent)] text-[var(--bg-primary)] hover:brightness-110 transition duration-300 cursor-pointer"
            >
              <Camera size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
}