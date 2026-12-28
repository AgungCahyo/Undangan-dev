"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, startTransition } from "react";
import { AnimatePresence } from "motion/react";
import { createPortal } from "react-dom";
import { Camera } from "lucide-react";
import { OPEN_PHOTOBOOTH_EVENT } from "@/src/lib/floating-bar";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";

const LazyPhotoBoothModal = dynamic(
  () =>
    import("@/src/components/photobooth/PhotoBoothModal").then(
      (mod) => mod.PhotoBoothModal
    ),
  { ssr: false }
);

function PhotoBoothLoadingOverlay({
  templateId,
  templateVersion,
  onClose,
}: {
  templateId?: string;
  templateVersion?: string;
  onClose: () => void;
}) {
  const theme = resolveGuestExperienceTheme({ templateId, templateVersion });
  const isPoster = theme.compositionKind === "poster-ticket";

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      data-kn-photobooth-loading={theme.templateId}
      role="dialog"
      aria-modal="true"
      aria-label="Memuat PhotoBooth Studio"
      onClick={onClose}
      style={{
        ...theme.portalCssVars,
        backgroundColor: theme.overlayBg,
        color: theme.ink,
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.border,
          borderWidth: theme.borderWidth,
          borderRadius: theme.dialogRadius,
          boxShadow: isPoster ? `6px 6px 0 ${theme.ink}` : "0 20px 60px -24px rgba(0,0,0,0.4)",
        }}
        className="flex flex-col items-center gap-3 border px-8 py-9 text-center max-w-xs w-full"
      >
        <div
          className="flex h-12 w-12 items-center justify-center border animate-pulse"
          style={{
            borderColor: theme.accent,
            color: theme.accent,
            borderRadius: theme.controlRadius,
          }}
        >
          <Camera size={22} strokeWidth={1.6} />
        </div>
        <p
          className="text-[10px] uppercase tracking-[0.24em] font-medium"
          style={{ color: theme.accent }}
        >
          {theme.eyebrowLabel}
        </p>
        <p
          className="text-sm"
          style={{ color: theme.inkSoft, fontFamily: theme.fontDisplay }}
        >
          Menyiapkan PhotoBooth...
        </p>
      </div>
    </div>,
    document.body
  );
}

export function PhotoBooth({
  guestName,
  autoOpen = false,
}: {
  guestName?: string;
  autoOpen?: boolean;
}) {
  const runtime = useInvitationRuntime();
  const [open, setOpen] = useState(false);
  const [modalLoaded, setModalLoaded] = useState(false);

  useEffect(() => {
    if (autoOpen) startTransition(() => setOpen(true));
  }, [autoOpen]);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_PHOTOBOOTH_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_PHOTOBOOTH_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open || modalLoaded) return;
    let cancelled = false;
    void import("@/src/components/photobooth/PhotoBoothModal").then(() => {
      if (!cancelled) setModalLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [open, modalLoaded]);

  return (
    <AnimatePresence>
      {open && !modalLoaded && (
        <PhotoBoothLoadingOverlay
          key="photobooth-loading"
          templateId={runtime.templateId}
          templateVersion={runtime.templateVersion}
          onClose={() => setOpen(false)}
        />
      )}
      {open && modalLoaded && (
        <LazyPhotoBoothModal
          key="photobooth"
          guestName={guestName}
          coupleNames={runtime.coupleNames}
          displayDate={runtime.displayDate}
          metaTitle={runtime.metaTitle}
          invitationSlug={runtime.invitationSlug}
          invitationId={runtime.invitationId}
          templateId={runtime.templateId}
          templateVersion={runtime.templateVersion}
          onClose={() => setOpen(false)}
        />
      )}
    </AnimatePresence>
  );
}
