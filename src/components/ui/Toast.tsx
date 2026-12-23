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
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";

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
  success: "border-[var(--status-success-border)]",
  error: "border-[var(--status-error-border)]",
  warning: "border-[var(--status-warning-border)]",
  info: "border-[var(--border)]",
  loading: "border-[var(--border)]",
};

const TONE_ICON_COLOR: Record<ToastKind, string> = {
  success: "text-[var(--status-success)]",
  error: "text-[var(--status-error)]",
  warning: "text-[var(--status-warning)]",
  info: "text-[var(--accent)]",
  loading: "text-[var(--text-secondary)]",
};

function ToastIcon({ kind }: { kind: ToastKind }) {
  const cls = `shrink-0 mt-0.5 ${TONE_ICON_COLOR[kind]}`;
  if (kind === "success") return <CheckCircle2 size={16} className={cls} aria-hidden="true" />;
  if (kind === "error") return <AlertCircle size={16} className={cls} aria-hidden="true" />;
  if (kind === "warning") return <AlertTriangle size={16} className={cls} aria-hidden="true" />;
  if (kind === "loading") return <Loader2 size={16} className={`${cls} animate-spin`} aria-hidden="true" />;
  return <Info size={16} className={cls} aria-hidden="true" />;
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
      {items.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="false"
          className="fixed bottom-20 sm:bottom-5 right-4 left-4 sm:left-auto sm:w-[360px] z-[95] flex flex-col gap-2 pointer-events-none"
        >
          {items.map((item) => (
            <div
              key={item.id}
              role={item.kind === "error" ? "alert" : "status"}
              className={`pointer-events-auto border bg-[var(--bg-elevated)] ${TONE_BORDER[item.kind]} px-4 py-3 shadow-sm flex items-start gap-3 text-[var(--text-primary)]`}
            >
              <ToastIcon kind={item.kind} />
              <div className="min-w-0 flex-1 space-y-0.5">
                {item.title ? (
                  <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </p>
                ) : null}
                <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed break-words">
                  {item.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Tutup notifikasi"
                className="shrink-0 p-1 -m-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}
