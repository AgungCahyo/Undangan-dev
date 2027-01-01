"use client";

const ALLOWED_MIDTRANS_SUFFIXES = [".midtrans.com", ".veritrans.co.id"] as const;

export function isSafeMidtransUrl(raw?: string | null): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_MIDTRANS_SUFFIXES.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
    );
  } catch {
    return false;
  }
}

export interface MidtransSnapCallbacks {
  onSuccess?: (result: unknown) => void;
  onPending?: (result: unknown) => void;
  onError?: (result: unknown) => void;
  onClose?: () => void;
}

declare global {
  interface Window {
    snap?: {
      pay: (token: string, callbacks?: MidtransSnapCallbacks) => void;
    };
  }
}

export function loadMidtransSnapScript(
  clientKey: string,
  isProduction: boolean
): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  const trimmedKey = clientKey.trim();
  if (!trimmedKey) return Promise.resolve(false);

  const src = isProduction
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";
  const oppositeSrc = isProduction
    ? "https://app.sandbox.midtrans.com/snap/snap.js"
    : "https://app.midtrans.com/snap/snap.js";

  const oppositeScript = document.querySelector<HTMLScriptElement>(
    `script[src="${oppositeSrc}"]`
  );
  if (oppositeScript) {
    oppositeScript.remove();
    window.snap = undefined;
  }

  const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
  if (existing && existing.getAttribute("data-client-key") !== trimmedKey) {
    existing.remove();
    window.snap = undefined;
  } else if (window.snap && existing) {
    return Promise.resolve(true);
  } else if (existing) {
    if (existing.dataset.snapFailed === "true") {
      existing.remove();
    } else {
      return new Promise((resolve) => {
        const started = Date.now();
        const timer = window.setInterval(() => {
          if (window.snap) {
            window.clearInterval(timer);
            resolve(true);
          } else if (
            existing.dataset.snapFailed === "true" ||
            Date.now() - started > 8000
          ) {
            window.clearInterval(timer);
            if (existing.dataset.snapFailed === "true") {
              existing.remove();
            }
            resolve(false);
          }
        }, 100);
      });
    }
  }

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.setAttribute("data-client-key", trimmedKey);
    script.async = true;
    script.onload = () => resolve(Boolean(window.snap));
    script.onerror = () => {
      script.dataset.snapFailed = "true";
      script.remove();
      resolve(false);
    };
    document.body.appendChild(script);
  });
}
