"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, startTransition } from "react";
import { AnimatePresence } from "motion/react";
import { OPEN_PHOTOBOOTH_EVENT } from "@/src/lib/floating-bar";

const LazyPhotoBoothModal = dynamic(
  () =>
    import("@/src/components/photobooth/PhotoBoothModal").then(
      (mod) => mod.PhotoBoothModal
    ),
  { ssr: false }
);

export function PhotoBooth({
  guestName,
  autoOpen = false,
}: {
  guestName?: string;
  autoOpen?: boolean;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (autoOpen) startTransition(() => setOpen(true));
  }, [autoOpen]);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_PHOTOBOOTH_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_PHOTOBOOTH_EVENT, onOpen);
  }, []);

  return (
    <AnimatePresence>
      {open && (
        <LazyPhotoBoothModal
          key="photobooth"
          guestName={guestName}
          onClose={() => setOpen(false)}
        />
      )}
    </AnimatePresence>
  );
}
