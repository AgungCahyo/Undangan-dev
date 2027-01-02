"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { MOTION_REDUCED_TRANSITION, TOAST_VARIANTS } from "@/src/lib/motion";

export type ToastKind = "success" | "error" | "warning" | "info" | "loading";

export interface ToastItem {
  id: string;
  kind: ToastKind;
  title?: string;
  message: string;
  durationMs: number;
}

export interface ToastOptions {
  kind?: ToastKind;
  title?: string;
  message: string;
  durationMs?: number;
}

interface ToastContextValue {
  notify: (input: ToastOptions) => string;
  success: (message: string, title?: string) => string;
  error: (message: string, title?: string) => string;
  warning: (message: string, title?: string) => string;
  info: (message: string, title?: string) => string;
  loading: (message: string, title?: string) => string;
  update: (id: string, input: ToastOptions) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const NOOP_ID = "";
const NOOP_TOAST: ToastContextValue = {
  notify: () => NOOP_ID,
  success: () => NOOP_ID,
  error: () => NOOP_ID,
  warning: () => NOOP_ID,
  info: () => NOOP_ID,
  loading: () => NOOP_ID,
  update: () => undefined,
  dismiss: () => undefined,
};

export function useToast(): ToastContextValue {
  return useContext(ToastContext) ?? NOOP_TOAST;
}

const TONE_BORDER: Record<ToastKind, string> = {
  success: "border-[#2f5d47]",
  error: "border-[#7d2e33]",
  warning: "border-[#8d6122]",
  info: "border-[#43332d]",
  loading: "border-[#43332d]",
};

const TONE_ICON_COLOR: Record<ToastKind, string> = {
  success: "text-[#8bd3a8] bg-[#214536]",
  error: "text-[#fca5a5] bg-[#4b1d21]",
  warning: "text-[#f2d28b] bg-[#4c3416]",
  info: "text-[#e8c67c] bg-[#2f2320]",
  loading: "text-[#f3eadc] bg-[#2f2320]",
};

function ToastIcon({ kind }: { kind: ToastKind }) {
  const cls = `shrink-0 h-7 w-7 rounded-full inline-flex items-center justify-center ${TONE_ICON_COLOR[kind]}`;
  if (kind === "success")
    return (
      <span className={cls}>
        <CheckCircle2 size={14} aria-hidden="true" />
      </span>
    );
  if (kind === "error")
    return (
      <span className={cls}>
        <AlertCircle size={14} aria-hidden="true" />
      </span>
    );
  if (kind === "warning")
    return (
      <span className={cls}>
        <AlertTriangle size={14} aria-hidden="true" />
      </span>
    );
  if (kind === "loading")
    return (
      <span className={cls}>
        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
      </span>
    );
  return (
    <span className={cls}>
      <Info size={14} aria-hidden="true" />
    </span>
  );
}

/**
 * Strips raw stack traces or technical database codes from toast notifications
 * so end users always receive clean, actionable copy.
 */
function sanitizeToastMessage(raw: string, kind: ToastKind): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (kind === "error") {
    if (/PGRST\d{3}|42P01|42501|23505|TypeError: Failed to fetch|SyntaxError|JWT expired/i.test(trimmed)) {
      return "Terjadi kesalahan. Silakan coba kembali beberapa saat lagi.";
    }
    if (trimmed.length > 220) {
      return `${trimmed.slice(0, 217)}...`;
    }
  }
  return trimmed;
}

function defaultDurationMs(kind: ToastKind): number {
  if (kind === "loading") return 0;
  if (kind === "error") return 5500;
  if (kind === "warning") return 4600;
  return 3800;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const prefersReduced = useReducedMotion();

  const clearTimer = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const dismiss = useCallback(
    (id: string) => {
      if (!id) return;
      clearTimer(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    },
    [clearTimer]
  );

  const scheduleDismiss = useCallback(
    (id: string, durationMs: number) => {
      clearTimer(id);
      if (durationMs > 0) {
        const timer = setTimeout(() => {
          timersRef.current.delete(id);
          setItems((prev) => prev.filter((item) => item.id !== id));
        }, durationMs);
        timersRef.current.set(id, timer);
      }
    },
    [clearTimer]
  );

  const notify = useCallback(
    (input: ToastOptions): string => {
      const kind: ToastKind = input.kind ?? "info";
      const message = sanitizeToastMessage(input.message, kind);
      if (!message) return NOOP_ID;

      const durationMs =
        typeof input.durationMs === "number" ? input.durationMs : defaultDurationMs(kind);
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      setItems((prev) => {
        const deduped = prev.filter((p) => p.message !== message || p.kind !== kind);
        return [...deduped.slice(-2), { id, kind, title: input.title, message, durationMs }];
      });

      scheduleDismiss(id, durationMs);
      return id;
    },
    [scheduleDismiss]
  );

  const update = useCallback(
    (id: string, input: ToastOptions) => {
      if (!id) return;
      const kind: ToastKind = input.kind ?? "info";
      const message = sanitizeToastMessage(input.message, kind);
      if (!message) {
        dismiss(id);
        return;
      }
      const durationMs =
        typeof input.durationMs === "number" ? input.durationMs : defaultDurationMs(kind);

      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, kind, title: input.title, message, durationMs } : item
        )
      );
      scheduleDismiss(id, durationMs);
    },
    [dismiss, scheduleDismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const t of timers.values()) {
        clearTimeout(t);
      }
      timers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      notify,
      success: (message, title) => notify({ kind: "success", message, title }),
      error: (message, title) => notify({ kind: "error", message, title }),
      warning: (message, title) => notify({ kind: "warning", message, title }),
      info: (message, title) => notify({ kind: "info", message, title }),
      loading: (message, title) => notify({ kind: "loading", message, title, durationMs: 0 }),
      update,
      dismiss,
    }),
    [notify, update, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-20 sm:bottom-5 right-4 left-4 sm:left-auto sm:w-[372px] z-[95] flex flex-col gap-2.5 pointer-events-none pb-[env(safe-area-inset-bottom)]"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map((item) => (
            <motion.div
              key={item.id}
              layout={!prefersReduced}
              variants={
                prefersReduced
                  ? {
                      hidden: { opacity: 0 },
                      visible: { opacity: 1, transition: MOTION_REDUCED_TRANSITION },
                      exit: { opacity: 0, transition: MOTION_REDUCED_TRANSITION },
                    }
                  : TOAST_VARIANTS
              }
              initial="hidden"
              animate="visible"
              exit="exit"
              drag={prefersReduced ? false : "x"}
              dragConstraints={{ left: 0, right: 160 }}
              dragElastic={{ left: 0.04, right: 0.6 }}
              onDragEnd={(_, info) => {
                if (info.offset.x > 72 || info.velocity.x > 400) {
                  dismiss(item.id);
                }
              }}
              role={item.kind === "error" ? "alert" : "status"}
              className={`pointer-events-auto rounded-[16px] border bg-[#1c1312] ${TONE_BORDER[item.kind]} pl-3.5 pr-2 py-3 shadow-[0_18px_42px_-12px_rgba(20,14,12,0.55)] flex items-center gap-3 text-[#f9f2e7]`}
            >
              <ToastIcon kind={item.kind} />
              <div className="min-w-0 flex-1 space-y-0.5">
                {item.title ? (
                  <p className="font-body text-xs font-semibold text-[#f9f2e7]">
                    {item.title}
                  </p>
                ) : null}
                <p className="font-body text-xs text-[#dfd2c0] leading-relaxed break-words">
                  {item.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Tutup notifikasi"
                className="shrink-0 min-h-[44px] min-w-[44px] -my-1.5 rounded-full inline-flex items-center justify-center text-[#c7b6a4] hover:text-[#f9f2e7] hover:bg-white/10 transition-colors"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
