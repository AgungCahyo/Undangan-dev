"use client";

import { useMemo } from "react";
import { Check, Minus } from "lucide-react";
import { MIN_PASSWORD_LENGTH } from "@/src/lib/validation/auth-inputs";

export function PasswordStrengthChecklist({ password }: { password: string }) {
  const checks = useMemo(
    () => [
      { ok: password.length >= MIN_PASSWORD_LENGTH, label: `Minimal ${MIN_PASSWORD_LENGTH} karakter` },
      { ok: /[a-zA-Z]/.test(password), label: "Mengandung huruf" },
      { ok: /\d/.test(password), label: "Mengandung angka" },
    ],
    [password]
  );

  const score = checks.filter((c) => c.ok).length;
  const strengthLabel =
    score === 0 ? "Belum diisi" : score === 1 ? "Lemah" : score === 2 ? "Cukup" : "Kuat";
  const barColor =
    score === 3
      ? "bg-[var(--status-success)]"
      : score === 2
        ? "bg-[var(--status-warning)]"
        : score === 1
          ? "bg-[var(--status-error)]"
          : "bg-[var(--border)]";

  return (
    <div className="mt-2.5 space-y-2" aria-live="polite">
      <div className="flex items-center justify-between gap-2 text-[11px] font-body text-[var(--text-tertiary)]">
        <span>Kekuatan kata sandi</span>
        <span
          className={
            score === 3
              ? "text-[var(--status-success)] font-medium"
              : score === 2
                ? "text-[var(--status-warning)] font-medium"
                : score === 1
                  ? "text-[var(--status-error)] font-medium"
                  : ""
          }
        >
          {strengthLabel}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <div
            key={step}
            className={`h-1 transition-colors ${score >= step ? barColor : "bg-[var(--border-subtle)]"}`}
          />
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-1 pt-0.5">
        {checks.map((c) => (
          <li
            key={c.label}
            className={`flex items-center gap-1.5 text-[11px] font-body ${
              c.ok ? "text-[var(--status-success)]" : "text-[var(--text-tertiary)]"
            }`}
          >
            {c.ok ? (
              <Check size={12} aria-hidden="true" className="shrink-0" />
            ) : (
              <Minus size={12} aria-hidden="true" className="shrink-0 opacity-60" />
            )}
            <span>{c.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
