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
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type ToastKind = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  kind: ToastKind;
  title?: string;
  message: string;
  durationMs: number;
}

interface ToastContextValue {
  notify: (input: {
    kind?: ToastKind;
    title?: string;
    message: string;
    durationMs?: number;
  }) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const NOOP_TOAST: ToastContextValue = {
  notify: () => undefined,
  success: () => undefined,
  error: () => undefined,
  warning: () => undefined,
  info: () => undefined,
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
};

const TONE_ICON_COLOR: Record<ToastKind, string> = {
  success: "text-[var(--status-success)]",
  error: "text-[var(--status-error)]",
  warning: "text-[var(--status-warning)]",
  info: "text-[var(--accent)]",
};

function ToastIcon({ kind }: { kind: ToastKind }) {
  const cls = `shrink-0 mt-0.5 ${TONE_ICON_COLOR[kind]}`;
  if (kind === "success") return <CheckCircle2 size={16} className={cls} aria-hidden="true" />;
  if (kind === "error") return <AlertCircle size={16} className={cls} aria-hidden="true" />;
  if (kind === "warning") return <AlertTriangle size={16} className={cls} aria-hidden="true" />;
  return <Info size={16} className={cls} aria-hidden="true" />;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (input: {
      kind?: ToastKind;
      title?: string;
      message: string;
      durationMs?: number;
    }) => {
      const message = input.message.trim();
      if (!message) return;

      const kind: ToastKind = input.kind ?? "info";
      const durationMs =
        typeof input.durationMs === "number"
          ? input.durationMs
          : kind === "error"
            ? 5500
            : 3800;

      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      setItems((prev) => {
        const deduped = prev.filter((p) => p.message !== message || p.kind !== kind);
        return [...deduped.slice(-2), { id, kind, title: input.title, message, durationMs }];
      });

      if (durationMs > 0) {
        const timer = setTimeout(() => {
          timersRef.current.delete(id);
          setItems((prev) => prev.filter((item) => item.id !== id));
        }, durationMs);
        timersRef.current.set(id, timer);
      }
    },
    []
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
      dismiss,
    }),
    [notify, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {items.length > 0 && (
        <div
          aria-live="polite"
          aria-atomic="false"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[360px] z-[95] flex flex-col gap-2 pointer-events-none"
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
