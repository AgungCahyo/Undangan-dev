"use client";

import { motion } from "motion/react";
import { Camera, Gamepad2 } from "lucide-react";
import { AutoScroll } from "@/src/components/AutoScroll";
import { MusicPlayer } from "@/src/components/MusicPlayer";
import { ThemeMenuButton } from "@/src/components/ThemeSwitcher";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { OPEN_PHOTOBOOTH_EVENT, PAUSE_AUTOSCROLL_EVENT } from "@/src/lib/floating-bar";

/**
 * Scroll ke section game. Auto-scroll harus dihentikan dulu: kalau tidak, ia
 * terus menggeser halaman tiap frame dan membatalkan scroll halus ini
 * (itu sebabnya tombol perlu di-tap berkali-kali saat undangan baru dibuka).
 * Setelah selesai, posisi dikoreksi sekali karena gambar/animasi yang baru
 * dimuat bisa menggeser tata letak di tengah perjalanan.
 */
function goToGame() {
  window.dispatchEvent(new Event(PAUSE_AUTOSCROLL_EVENT));

  const scrollTo = (behavior: ScrollBehavior) => {
    const el = document.getElementById("game");
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const top = window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2;
    window.scrollTo({ top: Math.max(0, top), behavior });
    return rect.top + rect.height / 2 - window.innerHeight / 2;
  };

  // Beri waktu React menghentikan loop auto-scroll sebelum mulai bergulir.
  window.setTimeout(() => {
    scrollTo("smooth");
    let done = false;
    const correct = () => {
      if (done) return;
      done = true;
      window.removeEventListener("scrollend", correct);
      const el = document.getElementById("game");
      if (!el) return;
      const r = el.getBoundingClientRect();
      const off = r.top + r.height / 2 - window.innerHeight / 2;
      if (Math.abs(off) > 60) scrollTo("smooth");
    };
    window.addEventListener("scrollend", correct, { once: true });
    window.setTimeout(correct, 1500); // fallback untuk browser tanpa scrollend
  }, 80);
}

function Divider() {
  return <span aria-hidden className="w-px h-5 bg-[var(--border)]" />;
}

/**
 * One floating bar for the guest's controls: auto-scroll · music · photo booth.
 * Rendered only once the invitation is open.
 */
export interface FloatingBarProps {
  showThemeMenu?: boolean;
  showGameButton?: boolean;
  showPhotoBooth?: boolean;
  showMusicButton?: boolean;
}

export function FloatingBar({
  showThemeMenu = true,
  showGameButton = true,
  showPhotoBooth = true,
  showMusicButton = true,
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
        transition={isEditorMode ? { duration: 0 } : { duration: 0.6, delay: 1, ease: [0.25, 0.1, 0.25, 1] }}
        role="toolbar"
        aria-label="Kontrol undangan"
        className="pointer-events-auto flex items-center max-w-full border border-[var(--border)] bg-[var(--bg-primary)]/90 backdrop-blur-md shadow-[0_12px_30px_-14px_rgba(0,0,0,0.35)]"
      >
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
              onClick={goToGame}
              aria-label="Ke permainan Catch the Love"
              className="w-12 h-11 md:w-14 md:h-12 flex items-center justify-center text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors duration-300"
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
              className="w-12 h-11 md:w-14 md:h-12 flex items-center justify-center bg-[var(--accent)] text-[var(--bg-primary)] hover:brightness-110 transition duration-300"
            >
              <Camera size={18} strokeWidth={1.5} />
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
}