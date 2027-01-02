"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, X } from "lucide-react";
import {
  BACKDROP_VARIANTS,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REDUCED_TRANSITION,
  MOTION_SPRING,
  POPOVER_VARIANTS,
  computePopoverPosition,
  getDrawerVariants,
  type ComputedPopoverPosition,
  type DrawerSide,
} from "@/src/lib/motion";
import {
  isTopOverlay,
  registerOverlay,
  useHasMounted,
  useOverlayBehavior,
} from "@/src/hooks/useOverlayBehavior";

/* ── Smart Portal Popover (Collision Detection, Auto-Flip, Nested Modal Safe) ── */
export interface MotionPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  preferredSide?: "top" | "bottom";
  align?: "start" | "center" | "end";
  offset?: number;
  width?: number;
  matchTriggerWidth?: boolean;
  className?: string;
  role?: "menu" | "listbox" | "dialog" | "tooltip";
  ariaLabel?: string;
  zIndexClassName?: string;
  children: ReactNode;
}

export function MotionPopover({
  open,
  onOpenChange,
  triggerRef,
  preferredSide = "bottom",
  align = "start",
  offset = 8,
  width,
  matchTriggerWidth = false,
  className = "",
  role = "dialog",
  ariaLabel,
  zIndexClassName = "z-[92]",
  children,
}: MotionPopoverProps) {
  const mounted = useHasMounted();
  const prefersReduced = useReducedMotion();
  const overlayId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const onOpenChangeRef = useRef(onOpenChange);
  const [position, setPosition] = useState<ComputedPopoverPosition | null>(null);
  const [resolvedWidth, setResolvedWidth] = useState<number | undefined>(width);

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const contentEl = contentRef.current;
    const nextWidth = matchTriggerWidth
      ? Math.max(rect.width, 160)
      : width ?? contentEl?.offsetWidth ?? 240;
    const nextHeight = contentEl?.offsetHeight || 220;

    setResolvedWidth(matchTriggerWidth ? nextWidth : width);
    setPosition(
      computePopoverPosition({
        triggerRect: rect,
        popoverWidth: Math.min(nextWidth, window.innerWidth - 24),
        popoverHeight: nextHeight,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        preferredSide,
        align,
        offset,
        padding: 12,
      })
    );
  }, [align, matchTriggerWidth, offset, preferredSide, triggerRef, width]);

  useLayoutEffect(() => {
    if (!open || !mounted) return;
    updatePosition();
    const raf = window.requestAnimationFrame(updatePosition);
    return () => window.cancelAnimationFrame(raf);
  }, [open, mounted, updatePosition, children]);

  useEffect(() => {
    if (!open) return;

    const unregister = registerOverlay(overlayId);

    const handleViewportChange = () => updatePosition();
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (contentRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      onOpenChangeRef.current(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isTopOverlay(overlayId)) {
        e.preventDefault();
        e.stopPropagation();
        onOpenChangeRef.current(false);
        triggerRef.current?.focus({ preventScroll: true });
      }
    };

    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      unregister();
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, overlayId, triggerRef, updatePosition]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          ref={contentRef}
          role={role}
          aria-label={ariaLabel}
          custom={position?.side ?? preferredSide}
          variants={POPOVER_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          transition={prefersReduced ? MOTION_REDUCED_TRANSITION : undefined}
          style={{
            position: "fixed",
            top: position ? `${position.top}px` : -9999,
            left: position ? `${position.left}px` : -9999,
            width: resolvedWidth ? `${resolvedWidth}px` : undefined,
            maxWidth: "calc(100vw - 24px)",
            maxHeight: position ? `${position.maxHeight}px` : "60dvh",
            transformOrigin: position?.transformOrigin ?? "top left",
            visibility: position ? "visible" : "hidden",
          }}
          className={`${zIndexClassName} overflow-y-auto overscroll-contain rounded-[14px] border border-[var(--ws-border,var(--border))] bg-[#fffdf9] shadow-[0_18px_46px_-14px_rgba(30,21,18,0.28)] focus:outline-none ${className}`}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

/* ── Accessible Animated Dropdown Menu (Keyboard Arrow Navigation) ── */
export interface DropdownMenuOption {
  id: string;
  label: string;
  icon?: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export function MotionDropdownMenu({
  open,
  onOpenChange,
  triggerRef,
  items,
  preferredSide = "bottom",
  align = "end",
  ariaLabel = "Menu opsi",
  header,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  items: readonly DropdownMenuOption[];
  preferredSide?: "top" | "bottom";
  align?: "start" | "center" | "end";
  ariaLabel?: string;
  header?: ReactNode;
}) {
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(
      menuContainerRef.current?.querySelectorAll<HTMLButtonElement>(
        'button[role="menuitem"]:not([disabled])'
      ) ?? []
    );
    if (buttons.length === 0) return;

    const currentIdx = buttons.findIndex((el) => el === document.activeElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      buttons[(currentIdx + 1) % buttons.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      buttons[(currentIdx - 1 + buttons.length) % buttons.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      buttons[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      buttons[buttons.length - 1]?.focus();
    }
  };

  return (
    <MotionPopover
      open={open}
      onOpenChange={onOpenChange}
      triggerRef={triggerRef}
      preferredSide={preferredSide}
      align={align}
      role="menu"
      ariaLabel={ariaLabel}
      width={240}
    >
      <div ref={menuContainerRef} onKeyDown={handleKeyDown} className="py-1.5 flex flex-col">
        {header ? (
          <div className="px-3.5 py-2 border-b border-[var(--ws-border-subtle,var(--border-subtle))] mb-1">
            {header}
          </div>
        ) : null}
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              onOpenChange(false);
              item.onSelect();
            }}
            className={`px-3.5 min-h-[44px] w-full text-left inline-flex items-center gap-2.5 text-sm sm:text-[13px] font-medium transition-colors disabled:opacity-50 ${
              item.destructive
                ? "text-[var(--status-error)] hover:bg-[var(--status-error-bg)] focus-visible:bg-[var(--status-error-bg)]"
                : "text-[var(--ws-text,var(--text-primary))] hover:bg-[var(--ws-soft,var(--bg-secondary))] focus-visible:bg-[var(--ws-soft,var(--bg-secondary))]"
            } focus-visible:outline-none`}
          >
            {item.icon ? <span className="shrink-0 opacity-80">{item.icon}</span> : null}
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </div>
    </MotionPopover>
  );
}

/* ── Animated Accessible Custom Select ── */
export interface MotionSelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

export function MotionSelect<T extends string>({
  value,
  options,
  onChange,
  placeholder = "Pilih opsi",
  ariaLabel,
  disabled = false,
  className = "",
}: {
  value: T;
  options: ReadonlyArray<MotionSelectOption<T>>;
  onChange: (value: T) => void;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const selected = options.find((opt) => opt.value === value);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('button[role="option"]') ?? []
    );
    if (items.length === 0) return;
    const idx = items.findIndex((el) => el === document.activeElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(idx + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`ws-input flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      >
        <span className={`truncate ${selected ? "text-[var(--text-primary)]" : "text-[var(--text-tertiary)]"}`}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`shrink-0 text-[var(--text-tertiary)] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <MotionPopover
        open={open}
        onOpenChange={setOpen}
        triggerRef={triggerRef}
        matchTriggerWidth
        role="listbox"
        ariaLabel={ariaLabel}
      >
        <div ref={listRef} onKeyDown={handleKeyDown} className="p-1.5 space-y-0.5">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                  triggerRef.current?.focus({ preventScroll: true });
                }}
                className={`w-full min-h-[44px] rounded-[10px] px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors ${
                  isSelected
                    ? "bg-[var(--ws-soft,var(--bg-secondary))] text-[var(--text-primary)] font-medium"
                    : "text-[var(--text-secondary)] hover:bg-[var(--ws-canvas,var(--bg-secondary))]/70 hover:text-[var(--text-primary)]"
                }`}
              >
                <span className="min-w-0">
                  <span className="block text-sm truncate">{opt.label}</span>
                  {opt.description ? (
                    <span className="block text-xs text-[var(--text-tertiary)] truncate">
                      {opt.description}
                    </span>
                  ) : null}
                </span>
                {isSelected ? (
                  <Check size={15} className="shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>
      </MotionPopover>
    </>
  );
}

/* ── Animated Slide-In Drawer (Swipe-to-Close on Mobile, Focus Trap, Scroll Lock) ── */
export function MotionDrawer({
  open,
  onClose,
  side = "right",
  ariaLabel,
  title,
  eyebrow,
  description,
  widthClassName = "max-w-md",
  dismissible = true,
  busy = false,
  zIndexClassName = "z-[82]",
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  side?: DrawerSide;
  ariaLabel?: string;
  title?: string;
  eyebrow?: string;
  description?: string;
  widthClassName?: string;
  dismissible?: boolean;
  busy?: boolean;
  zIndexClassName?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const mounted = useHasMounted();
  const prefersReduced = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);

  useOverlayBehavior({
    open,
    containerRef: panelRef,
    onClose,
    dismissible,
    busy,
    lockScroll: true,
    trapFocus: true,
    autoFocus: true,
  });

  if (!mounted) return null;

  const isHorizontal = side === "left" || side === "right";
  const alignClass =
    side === "left"
      ? "justify-start items-stretch"
      : side === "right"
        ? "justify-end items-stretch"
        : side === "top"
          ? "justify-center items-start"
          : "justify-center items-end";

  const borderClass =
    side === "left"
      ? "border-r h-full w-full"
      : side === "right"
        ? "border-l h-full w-full"
        : side === "top"
          ? "border-b w-full max-h-[85dvh] rounded-b-2xl"
          : "border-t w-full max-h-[90dvh] rounded-t-2xl";

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          variants={BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          transition={prefersReduced ? MOTION_REDUCED_TRANSITION : undefined}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel || title}
          onClick={(e) => {
            if (e.target === e.currentTarget && dismissible && !busy) {
              onClose();
            }
          }}
          className={`fixed inset-0 ${zIndexClassName} flex ${alignClass} bg-black/45 ${
            prefersReduced ? "" : "backdrop-blur-[2px]"
          }`}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            variants={
              prefersReduced
                ? {
                    hidden: { opacity: 0 },
                    visible: { opacity: 1, transition: MOTION_REDUCED_TRANSITION },
                    exit: { opacity: 0, transition: MOTION_REDUCED_TRANSITION },
                  }
                : getDrawerVariants(side)
            }
            initial="hidden"
            animate="visible"
            exit="exit"
            drag={
              prefersReduced || !dismissible || busy
                ? false
                : isHorizontal
                  ? "x"
                  : "y"
            }
            dragConstraints={
              side === "right"
                ? { left: 0, right: 260 }
                : side === "left"
                  ? { left: -260, right: 0 }
                  : side === "bottom"
                    ? { top: 0, bottom: 260 }
                    : { top: -260, bottom: 0 }
            }
            dragElastic={0.14}
            onDragEnd={(_, info) => {
              if (!dismissible || busy) return;
              const shouldClose =
                (side === "right" && (info.offset.x > 88 || info.velocity.x > 460)) ||
                (side === "left" && (info.offset.x < -88 || info.velocity.x < -460)) ||
                (side === "bottom" && (info.offset.y > 88 || info.velocity.y > 460)) ||
                (side === "top" && (info.offset.y < -88 || info.velocity.y < -460));
              if (shouldClose) onClose();
            }}
            className={`kn-workspace relative flex flex-col bg-[#fffdf9] border-[var(--ws-border,var(--border))] shadow-[0_24px_64px_-20px_rgba(26,18,16,0.42)] overflow-hidden focus:outline-none ${borderClass} ${
              isHorizontal ? widthClassName : ""
            }`}
          >
            {title ? (
              <div className="shrink-0 flex items-start justify-between gap-3 px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))] bg-[#faf3e8] border-b border-[var(--ws-border-subtle,var(--border-subtle))]">
                <div className="min-w-0">
                  {eyebrow ? (
                    <p className="font-body text-xs font-semibold uppercase tracking-[0.07em] text-[var(--accent-text)]">
                      {eyebrow}
                    </p>
                  ) : null}
                  <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--text-primary)] truncate mt-0.5">
                    {title}
                  </h2>
                  {description ? (
                    <p className="font-body text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                      {description}
                    </p>
                  ) : null}
                </div>
                {dismissible && !busy ? (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup panel"
                    className="p-2 rounded-full border border-[var(--ws-border,var(--border))] bg-[#fffdf9] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--ws-soft,#eee1cc)] min-h-[44px] min-w-[44px] inline-flex items-center justify-center shrink-0 transition-all active:scale-95"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
              {children}
            </div>

            {footer ? (
              <div className="shrink-0 border-t border-[var(--ws-border-subtle,var(--border-subtle))] bg-[#faf3e8] px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

/* ── Smooth GPU-Friendly Accordion ── */
export interface AccordionEntry {
  id: string;
  question: string;
  answer: ReactNode;
}

export function MotionAccordion({
  items,
  allowMultiple = false,
  variant = "card",
  className = "",
}: {
  items: readonly AccordionEntry[];
  allowMultiple?: boolean;
  variant?: "card" | "editorial";
  className?: string;
}) {
  const [openIds, setOpenIds] = useState<string[]>([]);
  const prefersReduced = useReducedMotion();

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const exists = prev.includes(id);
      if (exists) return prev.filter((item) => item !== id);
      return allowMultiple ? [...prev, id] : [id];
    });
  };

  const isEditorial = variant === "editorial";

  return (
    <div
      className={
        isEditorial
          ? `border-t border-[var(--ed-rule,var(--border))] divide-y divide-[var(--ed-rule,var(--border))] ${className}`
          : `ws-card overflow-hidden divide-y divide-[var(--ws-border-subtle)] ${className}`
      }
    >
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const panelId = `accordion-panel-${item.id}`;
        const triggerId = `accordion-trigger-${item.id}`;
        return (
          <div key={item.id} className={isEditorial ? "" : "px-5 sm:px-6"}>
            <button
              id={triggerId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => toggle(item.id)}
              className={`w-full flex items-center justify-between gap-6 text-left transition-colors ${
                isEditorial
                  ? "py-5 sm:py-6 min-h-[56px] text-[15px] sm:text-[17px] font-medium text-[var(--ed-ink,var(--text-primary))] hover:text-[var(--ed-primary,var(--accent-text))]"
                  : "py-5 min-h-[56px] text-sm sm:text-base font-medium text-[var(--ws-text)] hover:text-[var(--accent-text)]"
              }`}
            >
              <span className="leading-snug">{item.question}</span>
              <motion.span
                aria-hidden="true"
                animate={{ rotate: isOpen ? 45 : 0 }}
                transition={prefersReduced ? MOTION_REDUCED_TRANSITION : MOTION_SPRING.control}
                className={`text-2xl leading-none font-light shrink-0 inline-flex items-center justify-center w-7 h-7 ${
                  isEditorial
                    ? "text-[var(--ed-accent,var(--accent))]"
                    : "text-[var(--ws-text-muted)]"
                }`}
              >
                +
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  animate={prefersReduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={
                    prefersReduced
                      ? MOTION_REDUCED_TRANSITION
                      : { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis }
                  }
                  className="overflow-hidden"
                >
                  <div
                    className={`leading-relaxed max-w-[66ch] ${
                      isEditorial
                        ? "pb-6 text-[15px] text-[var(--ed-ink-soft,var(--text-secondary))]"
                        : "pb-5 text-sm text-[var(--ws-text-secondary)]"
                    }`}
                  >
                    {item.answer}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

/* ── Accessible Spring Toggle Switch (44px touch target) ── */
export function MotionToggle({
  checked,
  onChange,
  label,
  disabled = false,
  className = "",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center disabled:opacity-50 ${className}`}
    >
      <span
        className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors ${
          checked
            ? "bg-[var(--ws-primary,var(--text-primary))] border-transparent"
            : "bg-[var(--ws-soft,var(--bg-secondary))] border-[var(--ws-border,var(--border))]"
        }`}
      >
        <motion.span
          aria-hidden="true"
          animate={{ x: checked ? 20 : 2 }}
          transition={prefersReduced ? MOTION_REDUCED_TRANSITION : MOTION_SPRING.control}
          className="inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm"
        />
      </span>
    </button>
  );
}

/* ── Accessible Tooltip with Hover/Focus & Collision Awareness ── */
export function MotionTooltip({
  content,
  children,
  preferredSide = "top",
}: {
  content: string;
  children: ReactNode;
  preferredSide?: "top" | "bottom";
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setOpen(true), 220);
  };
  const hide = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setOpen(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <span
      ref={triggerRef}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      className="inline-flex"
    >
      {children}
      <MotionPopover
        open={open}
        onOpenChange={setOpen}
        triggerRef={triggerRef}
        preferredSide={preferredSide}
        align="center"
        offset={6}
        role="tooltip"
        zIndexClassName="z-[96]"
        className="!rounded-lg !px-2.5 !py-1.5 !bg-[var(--text-primary)] !text-[var(--bg-primary)] !border-transparent text-xs font-medium pointer-events-none"
      >
        {content}
      </MotionPopover>
    </span>
  );
}

/* ── Smooth GPU-Composited Progress Bar ── */
export function MotionProgressBar({
  value,
  max = 100,
  label,
  className = "",
}: {
  value: number;
  max?: number;
  label?: string;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(ratio * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`h-2 w-full overflow-hidden rounded-full bg-[var(--ws-soft,var(--bg-secondary))] ${className}`}
    >
      <motion.div
        initial={false}
        animate={{ scaleX: ratio }}
        transition={
          prefersReduced
            ? MOTION_REDUCED_TRANSITION
            : { duration: MOTION_DURATION.slow, ease: MOTION_EASE.emphasis }
        }
        style={{ transformOrigin: "left center" }}
        className="h-full w-full rounded-full bg-[var(--ws-primary,var(--accent-text))]"
      />
    </div>
  );
}

/* ── Subtle Expandable Card ── */
export function MotionExpandableCard({
  title,
  subtitle,
  defaultOpen = false,
  children,
  className = "",
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const prefersReduced = useReducedMotion();

  return (
    <div className={`ws-card overflow-hidden ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[52px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--ws-canvas,var(--bg-secondary))]/50 transition-colors"
      >
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[var(--ws-text,var(--text-primary))]">{title}</div>
          {subtitle ? (
            <div className="text-xs text-[var(--ws-text-secondary,var(--text-secondary))] mt-0.5">
              {subtitle}
            </div>
          ) : null}
        </div>
        <motion.span
          aria-hidden="true"
          animate={{ rotate: open ? 180 : 0 }}
          transition={prefersReduced ? MOTION_REDUCED_TRANSITION : MOTION_SPRING.control}
          className="shrink-0 text-[var(--ws-text-muted,var(--text-tertiary))]"
        >
          <ChevronDown size={16} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={
              prefersReduced
                ? MOTION_REDUCED_TRANSITION
                : { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis }
            }
            className="overflow-hidden border-t border-[var(--ws-border-subtle,var(--border-subtle))]"
          >
            <div className="p-4 sm:p-5">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ── Subtle Editorial Mount Reveal ── */
export function MotionReveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        prefersReduced
          ? MOTION_REDUCED_TRANSITION
          : { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis, delay }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}
