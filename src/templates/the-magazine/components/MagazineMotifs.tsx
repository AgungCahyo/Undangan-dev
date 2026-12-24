"use client";

import { TemplateDividerReveal } from "@/src/templates/shared/motion-presets";

export function MagazineSectionMasthead({
  folio,
  label,
  title,
  note,
}: {
  folio: string;
  label: string;
  title?: string;
  note?: string;
}) {
  return (
    <header className="mb-10 sm:mb-14">
      <div className="flex items-center justify-between gap-4 pb-2.5 border-b-2 border-[#111110]">
        <span className="mg-meta text-[#111110]">{label}</span>
        <span className="mg-meta text-[#8F241E]">{folio}</span>
      </div>
      {(title || note) && (
        <div className="pt-5 sm:pt-7 flex flex-col md:flex-row md:items-end justify-between gap-4">
          {title && (
            <h2 className="mg-display text-[clamp(2.35rem,5.8vw,4.5rem)] leading-[0.95] text-[#111110] text-balance">
              {title}
            </h2>
          )}
          {note && (
            <p className="text-xs sm:text-sm text-[#57534C] max-w-sm leading-relaxed md:text-right">
              {note}
            </p>
          )}
        </div>
      )}
    </header>
  );
}

export function MagazineRule({
  strong = false,
  className = "",
}: {
  strong?: boolean;
  className?: string;
}) {
  return (
    <TemplateDividerReveal
      personality="magazine"
      origin="left"
      className={`${strong ? "h-[2px] bg-[#111110]" : "h-px bg-[#D6D2C9]"} ${className}`}
    />
  );
}
