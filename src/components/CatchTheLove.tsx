"use client";

import { motion } from "motion/react";
import { useHydratedReducedMotion } from "@/src/hooks/useHydratedReducedMotion";
import { Heart, Mail, Sparkles, Star, Trophy } from "lucide-react";
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CornerFrame } from "@/src/components/ui/CornerFrame";
import type { LeaderboardEntry } from "@/src/lib/game-score-service";
import { resolveFeatureAdapter } from "@/src/templates/shared/feature-adapters";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";
import { PAUSE_AUTOSCROLL_EVENT } from "@/src/lib/floating-bar";
import { CATCH_LOVE_BEST_KEY, CATCH_LOVE_NAME_KEY } from "@/src/constants/storage-keys";
import { getErrorMessage } from "@/src/lib/errors";
import { GAME, basketTop, createGame, stepGame, type GameState } from "@/src/lib/catch-love";
import { resolveCatchLoveTheme, type CatchLoveThemeConfig } from "@/src/lib/catch-love-themes";
import { resolveGuestExperienceTheme } from "@/src/lib/guest-experience-theme";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";

const BEST_KEY = CATCH_LOVE_BEST_KEY;
const NAME_KEY = CATCH_LOVE_NAME_KEY;

type Phase = "idle" | "playing" | "done";
type SaveState = "idle" | "saving" | "saved" | "error";

function readBest(): number {
  try {
    const n = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function writeBest(n: number) {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* mode privat: skor tertinggi hanya berlaku di sesi ini */
  }
}

interface ResolvedPalette {
  accent: string;
  text: string;
  good: string;
  bad: string;
  time: string;
  catcher: string;
  catcherTrim: string;
}

function readPalette(theme: CatchLoveThemeConfig): ResolvedPalette {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  const docAccent = v("--accent", "#b89a72");
  const docText = v("--text-primary", "#2b2520");

  if (!theme.useThemeVars) {
    return {
      accent: theme.surfaceTint,
      text: theme.inkColor,
      good: theme.goodColor,
      bad: theme.badColor,
      time: theme.timeColor,
      catcher: theme.catcherColor,
      catcherTrim: theme.catcherTrim,
    };
  }
  return {
    accent: docAccent,
    text: docText,
    good: theme.goodColor,
    bad: theme.badColor,
    time: theme.timeColor,
    catcher: docAccent,
    catcherTrim: docText,
  };
}

function heartPath(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.9);
  ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 0.6, -s * 1.1, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 0.6, -s * 1.1, s * 1.4, -s * 0.1, 0, s * 0.9);
  ctx.closePath();
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  style: CatchLoveThemeConfig["spriteStyle"],
  kind: "red" | "black" | "time",
  r: number,
  pal: ResolvedPalette
) {
  // Bonus waktu (berbeda bentuk untuk nuansa tiap template)
  if (kind === "time") {
    const cr = r * 1.05;
    ctx.shadowColor = pal.time;
    ctx.shadowBlur = 10;
    ctx.fillStyle = pal.time;
    ctx.beginPath();
    if (style === "citrus") {
      // Irisan lemon Sorrento
      ctx.ellipse(0, 0, cr * 1.08, cr * 0.88, -0.2, 0, Math.PI * 2);
    } else if (style === "editorial") {
      // Belah ketupat emas edisi majalah
      ctx.moveTo(0, -cr * 1.1);
      ctx.lineTo(cr * 0.95, 0);
      ctx.lineTo(0, cr * 1.1);
      ctx.lineTo(-cr * 0.95, 0);
      ctx.closePath();
    } else {
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,0.88)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, cr * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -cr * 0.38);
    ctx.lineTo(0, 0);
    ctx.lineTo(cr * 0.28, cr * 0.18);
    ctx.stroke();
    return;
  }

  const fill = kind === "red" ? pal.good : pal.bad;

  if (style === "letter") {
    // Surat cinta mini bersegel lilin untuk The Letter
    const w = r * 2.25;
    const h = r * 1.52;
    ctx.fillStyle = kind === "red" ? "#fcf8f3" : "#3a2a2c";
    ctx.strokeStyle = kind === "red" ? pal.good : "#1b1113";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    // Flap segitiga amplop
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(0, h * 0.12);
    ctx.lineTo(w / 2, -h / 2);
    ctx.stroke();
    // Segel lilin mini
    ctx.beginPath();
    ctx.arc(0, h * 0.08, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    return;
  }

  if (style === "seal") {
    // Segel lilin berlekuk halus + hati emboss
    ctx.beginPath();
    const spikes = 10;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? r * 1.05 : r * 0.92;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.scale(0.55, 0.55);
    heartPath(ctx, r);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fill();
    ctx.restore();
    return;
  }

  if (style === "botanical") {
    // Kelopak mawar / daun ditekan
    ctx.fillStyle = fill;
    heartPath(ctx, r * 0.96);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.38)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.7);
    ctx.lineTo(0, -r * 0.25);
    ctx.stroke();
    if (kind === "red") {
      ctx.fillStyle = "#5f7a55";
      ctx.beginPath();
      ctx.ellipse(r * 0.58, r * 0.45, r * 0.34, r * 0.16, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (style === "editorial") {
    // Markah majalah bold
    if (kind === "red") {
      heartPath(ctx, r * 0.98);
      ctx.fillStyle = fill;
      ctx.fill();
    } else {
      ctx.fillStyle = fill;
      ctx.save();
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.35);
      ctx.lineTo(r * 0.35, r * 0.35);
      ctx.moveTo(r * 0.35, -r * 0.35);
      ctx.lineTo(-r * 0.35, r * 0.35);
      ctx.stroke();
    }
    return;
  }

  if (style === "star" && kind === "red") {
    ctx.fillStyle = fill;
    heartPath(ctx, r);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.38, -r * 0.42, r * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fill();
    return;
  }

  // Default & citrus heart with crisp highlight
  heartPath(ctx, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-r * 0.45, -r * 0.45, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = kind === "red" ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.18)";
  ctx.fill();
}

function drawCatcher(
  ctx: CanvasRenderingContext2D,
  style: CatchLoveThemeConfig["catcherStyle"],
  x: number,
  top: number,
  pal: ResolvedPalette
) {
  const half = GAME.BASKET_W / 2;
  const h = GAME.BASKET_H;
  ctx.save();

  if (style === "envelope") {
    // Amplop terbuka penangkap surat cinta / segel
    ctx.shadowColor = "rgba(45, 31, 33, 0.18)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = pal.catcher;
    ctx.strokeStyle = pal.catcherTrim;
    ctx.lineWidth = 1.6;
    ctx.fillRect(x - half, top, GAME.BASKET_W, h);
    ctx.strokeRect(x - half, top, GAME.BASKET_W, h);
    ctx.shadowBlur = 0;
    // Lipatan dalam V
    ctx.beginPath();
    ctx.moveTo(x - half, top);
    ctx.lineTo(x, top + h * 0.56);
    ctx.lineTo(x + half, top);
    ctx.stroke();
    // Stiker segel kecil di tengah
    ctx.beginPath();
    ctx.arc(x, top + h * 0.58, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = pal.catcherTrim;
    ctx.fill();
    ctx.restore();
    return;
  }

  if (style === "pocket") {
    // Kantong herbarium / folio editorial persegi tegas
    ctx.fillStyle = pal.catcher;
    ctx.fillRect(x - half, top, GAME.BASKET_W, h);
    ctx.strokeStyle = pal.catcherTrim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - half, top);
    ctx.lineTo(x + half, top);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(x - half + 5, top + 4, GAME.BASKET_W - 10, h - 8);
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  if (style === "stampbox") {
    // Kotak kartu pos berstempel (The Riviera)
    ctx.fillStyle = pal.catcher;
    ctx.fillRect(x - half, top, GAME.BASKET_W, h);
    ctx.strokeStyle = pal.catcherTrim;
    ctx.lineWidth = 2;
    ctx.fillRect(x - half - 2, top - 2, GAME.BASKET_W + 4, 4);
    ctx.beginPath();
    ctx.moveTo(x - half + 6, top + h * 0.52);
    ctx.lineTo(x + half - 6, top + h * 0.52);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (style === "tray") {
    // Baki editorial datar minimalis
    ctx.fillStyle = pal.catcher;
    ctx.fillRect(x - half, top + 4, GAME.BASKET_W, h - 4);
    ctx.fillStyle = pal.catcherTrim;
    ctx.fillRect(x - half - 4, top, GAME.BASKET_W + 8, 5);
    ctx.restore();
    return;
  }

  // Keranjang anyam klasik
  const inset = 9;
  ctx.shadowColor = pal.accent;
  ctx.shadowBlur = 14;
  ctx.fillStyle = pal.catcher;
  ctx.beginPath();
  ctx.moveTo(x - half, top);
  ctx.lineTo(x + half, top);
  ctx.lineTo(x + half - inset, top + h);
  ctx.lineTo(x - half + inset, top + h);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const wx = x - half + (GAME.BASKET_W * i) / 5;
    ctx.beginPath();
    ctx.moveTo(wx, top + 4);
    ctx.lineTo(wx + (i - 2.5) * -1.6, top + h);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x - half + 3, top + h * 0.55);
  ctx.lineTo(x + half - 3, top + h * 0.55);
  ctx.stroke();
  ctx.fillStyle = pal.catcherTrim;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(x - half - 3, top - 3, GAME.BASKET_W + 6, 5);
  ctx.restore();
}

function draw(
  ctx: CanvasRenderingContext2D,
  g: GameState,
  pal: ResolvedPalette,
  theme: CatchLoveThemeConfig,
  dpr: number
) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, GAME.W, GAME.H);

  // Latar lembut selaras palet template
  if (theme.id === "the-letter") {
    // Garis kertas surat tipis halus
    ctx.strokeStyle = "rgba(125, 46, 59, 0.065)";
    ctx.lineWidth = 1;
    for (let y = 36; y < GAME.H - 40; y += 34) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(GAME.W - 24, y);
      ctx.stroke();
    }
  } else {
    const bg = ctx.createRadialGradient(GAME.W / 2, GAME.H, 20, GAME.W / 2, GAME.H, GAME.H);
    bg.addColorStop(0, pal.accent.startsWith("#") ? `${pal.accent}24` : "rgba(0,0,0,0.06)");
    bg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, GAME.W, GAME.H);
  }

  for (const h of g.hearts) {
    ctx.save();
    ctx.translate(h.x + Math.sin(h.phase + h.y * 0.025) * 3, h.y);
    ctx.rotate(Math.sin(h.phase + h.y * 0.02) * 0.18);
    drawSprite(ctx, theme.spriteStyle, h.kind, h.r, pal);
    ctx.restore();
  }

  drawCatcher(ctx, theme.catcherStyle, g.basketX, basketTop(), pal);

  // Percikan kecil saat menangkap item baik
  ctx.save();
  for (const p of g.pops) {
    if (!p.good) continue;
    const t = p.age / 0.7;
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.fillStyle = p.kind === "time" ? pal.time : pal.good;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(
        p.x + Math.cos(a) * t * 28,
        p.y + 6 + Math.sin(a) * t * 18,
        2.2 * (1 - t) + 0.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }
  ctx.restore();

  // +10 / -5 / +5s
  ctx.save();
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const p of g.pops) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / 0.7);
    ctx.fillStyle = p.kind === "time" ? pal.time : p.good ? pal.good : pal.bad;
    ctx.fillText(p.text, p.x, p.y - p.age * 46);
  }
  ctx.restore();
}

export function CatchTheLove({
  guestName,
  templateId,
}: {
  guestName?: string;
  templateId?: string;
} = {}) {
  const runtime = useInvitationRuntime();
  const reduceMotion = useHydratedReducedMotion();
  const resolvedTemplateId = templateId ?? runtime.templateId;
  const theme = useMemo(
    () => resolveCatchLoveTheme(resolvedTemplateId),
    [resolvedTemplateId]
  );

  const { invitationSlug, isPreview, renderMode = "published", capabilities } = runtime;
  const miniGameCapability = capabilities?.miniGame;
  const miniGameAvailable = !miniGameCapability || miniGameCapability.visible;
  const isEditorMode = renderMode === "editor";
  const disableMotion = isEditorMode || Boolean(reduceMotion);
  const adapter = useMemo(
    () => resolveFeatureAdapter({ renderMode, isPreview }),
    [renderMode, isPreview]
  );

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameState>(createGame());
  const inputRef = useRef<{ targetX: number | null; left: boolean; right: boolean }>({
    targetX: null,
    left: false,
    right: false,
  });
  const bestRef = useRef(0);
  const visibleRef = useRef(true);

  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(GAME.DURATION);
  const [best, setBest] = useState(0);
  const [newRecord, setNewRecord] = useState(false);
  const [board, setBoard] = useState<LeaderboardEntry[] | null>(null);
  const [boardError, setBoardError] = useState(false);
  const [playerName, setPlayerName] = useState(guestName?.trim() ?? "");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState("");

  const loadBoard = useCallback(() => {
    if (adapter.isPreview || adapter.isEditor) return;
    void adapter.loadLeaderboard(invitationSlug).then((res) => {
      if (res.status === "ok") {
        setBoard(res.data);
        setBoardError(false);
      } else if (res.status === "error") {
        setBoardError(true);
      }
    });
  }, [adapter, invitationSlug]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    if (guestName?.trim()) return;
    try {
      const saved = localStorage.getItem(NAME_KEY);
      if (saved) startTransition(() => setPlayerName(saved));
    } catch {
      /* abaikan */
    }
  }, [guestName]);

  const save = useCallback(
    async (name: string, finalScore: number) => {
      const clean = name.trim();
      if (!clean || finalScore <= 0) return;
      if (adapter.isEditor) return;
      setSaveState("saving");
      setSaveError("");
      try {
        const outcome = await adapter.submitGameScore({
          playerName: clean,
          score: finalScore,
          invitationSlug,
        });
        if (!outcome.ok) {
          setSaveState("error");
          setSaveError(outcome.message);
          return;
        }
        setBoard(outcome.data ?? []);
        setSaveState("saved");
        try {
          localStorage.setItem(NAME_KEY, clean);
        } catch {
          /* abaikan */
        }
      } catch (e) {
        setSaveState("error");
        setSaveError(getErrorMessage(e, "Gagal menyimpan skor."));
      }
    },
    [adapter, invitationSlug]
  );

  useEffect(() => {
    const saved = readBest();
    bestRef.current = saved;
    startTransition(() => setBest(saved));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = GAME.W * dpr;
    canvas.height = GAME.H * dpr;
    draw(ctx, gameRef.current, readPalette(theme), theme, dpr);
  }, [theme]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.intersectionRatio >= 0.4;
      },
      { threshold: [0, 0.4, 1] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const g = gameRef.current;
    const input = inputRef.current;

    let pal = readPalette(theme);
    let palAt = performance.now();
    let last = performance.now();
    let shownSecs: number = GAME.DURATION;
    let raf = 0;
    let stopped = false;

    const tick = (now: number) => {
      raf = 0;
      if (stopped || document.hidden) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (visibleRef.current) {
        const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        const changed = stepGame(g, dt, { targetX: input.targetX, dir: dir as -1 | 0 | 1 });
        if (changed) setScore(g.score);
        const secs = Math.ceil(g.timeLeft);
        if (secs !== shownSecs) {
          shownSecs = secs;
          setTimeLeft(secs);
        }

        if (now - palAt > 500) {
          pal = readPalette(theme);
          palAt = now;
        }
        draw(ctx, g, pal, theme, dpr);
      }

      if (g.timeLeft <= 0) {
        setScore(g.score);
        setTimeLeft(0);
        if (g.score > bestRef.current) {
          bestRef.current = g.score;
          writeBest(g.score);
          setBest(g.score);
          setNewRecord(true);
        }
        stopped = true;
        setPhase("done");
        if (guestName?.trim()) void save(guestName, g.score);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const onKey = (down: boolean) => (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") input.left = down;
      else if (k === "arrowright" || k === "d") input.right = down;
      else return;
      if (down) input.targetX = null;
      e.preventDefault();
    };
    const onVisibility = () => {
      if (document.hidden) {
        input.left = false;
        input.right = false;
        input.targetX = null;
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      } else if (!stopped && !raf && g.timeLeft > 0) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const onKeyDown = onKey(true);
    const onKeyUp = onKey(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onVisibility);

    raf = requestAnimationFrame(tick);
    return () => {
      stopped = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase, guestName, save, theme]);

  const start = useCallback(() => {
    if (isEditorMode || !miniGameAvailable) return;
    gameRef.current = createGame();
    inputRef.current = { targetX: null, left: false, right: false };
    setScore(0);
    setTimeLeft(GAME.DURATION);
    setNewRecord(false);
    setSaveState("idle");
    setSaveError("");
    setPhase("playing");
    window.dispatchEvent(new Event(PAUSE_AUTOSCROLL_EVENT));
    wrapRef.current?.scrollIntoView({ block: "center", behavior: disableMotion ? "auto" : "smooth" });
  }, [disableMotion, isEditorMode, miniGameAvailable]);

  const movePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== "playing") return;
    const rect = e.currentTarget.getBoundingClientRect();
    inputRef.current.targetX = ((e.clientX - rect.left) / rect.width) * GAME.W;
  };

  const needsName = phase === "done" && !guestName?.trim() && saveState !== "saved";
  const myKey = playerName.trim().toLowerCase();

  const frameWrapperClass =
    theme.frameStyle === "stamp"
      ? "border border-dashed p-2.5"
      : theme.frameStyle === "double"
        ? "border-2 p-1.5"
        : theme.frameStyle === "sharp"
          ? "border-2 p-0"
          : theme.frameStyle === "envelope"
            ? "border border-dashed p-2.5"
            : theme.frameStyle === "herbarium"
              ? "border border-dashed p-2 rounded-[14px]"
              : theme.frameStyle === "minimal"
                ? "p-0"
                : "relative p-2 sm:p-3";

  const IdleIcon =
    theme.spriteStyle === "letter"
      ? Mail
      : theme.spriteStyle === "star"
        ? Star
        : theme.spriteStyle === "editorial"
          ? Sparkles
          : Heart;

  const headingContent = (
    <div className="text-center mb-8 space-y-2">
      <p
        className="text-[10.5px] uppercase tracking-[0.2em]"
        style={{ fontFamily: theme.accentFont, color: theme.surfaceTint }}
      >
        {theme.eyebrow}
      </p>
      <h2
        className="text-[clamp(1.75rem,3.6vw,2.45rem)] leading-[1.12] font-normal"
        style={{ fontFamily: theme.displayFont, color: theme.inkColor }}
      >
        {theme.title}
      </h2>
      <p
        className="text-sm sm:text-base max-w-sm mx-auto"
        style={{
          fontFamily: theme.scriptFont ?? theme.bodyFont,
          color: theme.inkSoft,
          fontSize: theme.scriptFont ? "1.18rem" : undefined,
        }}
      >
        {theme.subtitle}
      </p>
    </div>
  );

  const innerContent = (
    <div ref={wrapRef}>
      <div className="grid grid-cols-3 text-center mb-5" aria-live="off">
        {[
          { label: "Skor", value: score },
          { label: "Waktu", value: `${timeLeft}s` },
          { label: "Terbaik", value: best },
        ].map((item) => (
          <div key={item.label}>
            <p
              className="text-[10px] uppercase tracking-[0.18em] mb-1"
              style={{ fontFamily: theme.accentFont, color: theme.inkSoft }}
            >
              {item.label}
            </p>
            <p
              className="text-2xl tabular-nums leading-none"
              style={{ fontFamily: theme.displayFont, color: theme.inkColor }}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div
        className={`relative ${frameWrapperClass}`}
        style={{
          borderColor: theme.borderColor,
          color: theme.surfaceTint,
          backgroundColor:
            theme.frameStyle === "stamp" || theme.frameStyle === "envelope"
              ? theme.canvasBg
              : "transparent",
        }}
      >
        {theme.frameStyle === "corner" && <CornerFrame />}
        <div
          className="relative overflow-hidden select-none border"
          style={{
            borderColor: theme.borderColor,
            backgroundColor: theme.canvasBg,
            borderRadius: theme.canvasRadius,
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              if (phase !== "playing") return;
              e.currentTarget.setPointerCapture(e.pointerId);
              movePointer(e);
            }}
            onPointerMove={movePointer}
            style={{ touchAction: phase === "playing" ? "none" : "pan-y" }}
            className="block w-full h-auto"
            role="img"
            aria-label="Area permainan: geser untuk menangkap item baik dan menghindari rintangan"
          />

          {phase === "playing" && (
            <p
              aria-hidden="true"
              className="pointer-events-none absolute top-2 inset-x-2 text-center text-[11px]"
              style={{ fontFamily: theme.bodyFont, color: theme.inkSoft }}
            >
              {theme.playHint}
            </p>
          )}

          {phase !== "playing" && (
            <div
              className="absolute inset-0 overflow-y-auto flex flex-col items-center justify-center gap-3 sm:gap-4 px-4 py-5 text-center backdrop-blur-[2px]"
              style={{
                backgroundColor: theme.useThemeVars
                  ? "color-mix(in srgb, var(--bg-primary) 90%, transparent)"
                  : `${theme.canvasBg}e8`,
              }}
            >
              {phase === "idle" ? (
                <>
                  <IdleIcon
                    size={26}
                    strokeWidth={1.6}
                    fill={theme.spriteStyle === "letter" ? "none" : theme.goodColor}
                    style={{ color: theme.goodColor }}
                    aria-hidden="true"
                  />
                  <p
                    className="text-2xl sm:text-3xl leading-tight"
                    style={{ fontFamily: theme.displayFont, color: theme.inkColor }}
                  >
                    {theme.title}
                  </p>
                  <ul
                    className="text-xs sm:text-sm flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 max-w-[260px]"
                    style={{ fontFamily: theme.bodyFont, color: theme.inkSoft }}
                  >
                    <li className="flex items-center gap-1.5 tabular-nums">
                      <span
                        aria-hidden="true"
                        className="inline-block w-2.5 h-2.5"
                        style={{
                          backgroundColor: theme.goodColor,
                          borderRadius: theme.spriteStyle === "editorial" ? "0" : "999px",
                        }}
                      />
                      +{GAME.RED_POINTS}
                    </li>
                    <li className="flex items-center gap-1.5 tabular-nums">
                      <span
                        aria-hidden="true"
                        className="inline-block w-2.5 h-2.5"
                        style={{ backgroundColor: theme.badColor }}
                      />
                      −{GAME.BLACK_PENALTY}
                    </li>
                    <li className="flex items-center gap-1.5 tabular-nums">
                      <span
                        aria-hidden="true"
                        className="inline-block w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: theme.timeColor }}
                      />
                      +{GAME.BONUS_SECONDS}s
                    </li>
                    <li className="w-full text-xs opacity-85">
                      Waktu {GAME.DURATION} detik · Geser atau panah kiri/kanan
                    </li>
                  </ul>
                  <button
                    type="button"
                    onClick={start}
                    className="min-h-[44px] px-8 py-2.5 text-[11px] uppercase tracking-[0.18em] transition-opacity hover:opacity-90 cursor-pointer shrink-0"
                    style={{
                      backgroundColor: theme.buttonBg,
                      color: theme.onButtonColor,
                      borderRadius: theme.buttonRadius,
                      fontFamily: theme.accentFont,
                    }}
                  >
                    Mulai Bermain
                  </button>
                </>
              ) : (
                <>
                  <p
                    className="text-[10px] uppercase tracking-[0.2em]"
                    style={{ fontFamily: theme.accentFont, color: theme.inkSoft }}
                  >
                    Waktu habis
                  </p>
                  <p
                    className="text-5xl sm:text-6xl tabular-nums leading-none"
                    style={{ fontFamily: theme.displayFont, color: theme.inkColor }}
                  >
                    {score}
                  </p>
                  <p
                    className="text-xs sm:text-sm"
                    style={{ fontFamily: theme.bodyFont, color: theme.inkSoft }}
                  >
                    {newRecord ? "Rekor baru tercatat!" : `Skor tertinggi: ${best}`}
                  </p>

                  {needsName && score > 0 && (
                    <form
                      className="w-full max-w-[260px] flex flex-col items-center gap-2.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void save(playerName, score);
                      }}
                    >
                      <input
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        maxLength={40}
                        placeholder="Nama Anda untuk papan peringkat"
                        aria-label="Nama untuk papan peringkat"
                        className="w-full border-b bg-transparent py-2 text-center text-base sm:text-sm outline-none min-h-[44px]"
                        style={{
                          borderColor: theme.borderColor,
                          color: theme.inkColor,
                          fontFamily: theme.bodyFont,
                        }}
                      />
                      <button
                        type="submit"
                        disabled={!playerName.trim() || saveState === "saving"}
                        className="min-h-[44px] px-6 py-2 border text-[10.5px] uppercase tracking-[0.18em] cursor-pointer disabled:opacity-50"
                        style={{
                          borderColor: theme.inkColor,
                          color: theme.inkColor,
                          borderRadius: theme.buttonRadius,
                          fontFamily: theme.accentFont,
                        }}
                      >
                        {saveState === "saving" ? "Menyimpan…" : "Simpan skor"}
                      </button>
                    </form>
                  )}
                  {saveState === "saved" && (
                    <p
                      className="text-[10.5px] uppercase tracking-[0.18em]"
                      style={{ fontFamily: theme.accentFont, color: theme.surfaceTint }}
                    >
                      Skor tersimpan di papan peringkat
                    </p>
                  )}
                  {saveState === "saving" && guestName?.trim() && (
                    <p
                      className="text-[10.5px] uppercase tracking-[0.18em]"
                      style={{ fontFamily: theme.accentFont, color: theme.inkSoft }}
                    >
                      Menyimpan skor…
                    </p>
                  )}
                  {saveState === "error" && (
                    <p
                      className="text-xs break-words"
                      style={{ fontFamily: theme.bodyFont, color: theme.inkSoft }}
                    >
                      {saveError}
                      {!isPreview && (
                        <>
                          {" "}
                          <button
                            type="button"
                            className="underline"
                            onClick={() => void save(playerName || guestName || "", score)}
                          >
                            Coba lagi
                          </button>
                        </>
                      )}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={start}
                    className="min-h-[44px] px-6 py-2 border text-[10.5px] uppercase tracking-[0.18em] cursor-pointer"
                    style={{
                      borderColor: theme.inkColor,
                      color: theme.inkColor,
                      borderRadius: theme.buttonRadius,
                      fontFamily: theme.accentFont,
                    }}
                  >
                    Main lagi
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Papan peringkat */}
      <div className="mt-9">
        <div
          className="flex items-center justify-center gap-2 mb-4"
          style={{ color: theme.surfaceTint }}
        >
          <Trophy size={15} strokeWidth={1.5} aria-hidden="true" />
          <p
            className="text-[10.5px] uppercase tracking-[0.2em]"
            style={{ fontFamily: theme.accentFont }}
          >
            Papan Peringkat
          </p>
        </div>
        {isPreview ? (
          <p
            className="text-center text-sm"
            style={{ fontFamily: theme.bodyFont, color: theme.inkSoft }}
          >
            Mode pratinjau — papan peringkat aktif di undangan terbitan.
          </p>
        ) : boardError ? (
          <p
            className="text-center text-sm"
            style={{ fontFamily: theme.bodyFont, color: theme.inkSoft }}
          >
            Papan peringkat belum bisa dimuat.{" "}
            <button type="button" className="underline" onClick={loadBoard}>
              Coba lagi
            </button>
          </p>
        ) : board === null ? (
          <p
            className="text-center text-sm"
            style={{ fontFamily: theme.bodyFont, color: theme.inkSoft }}
          >
            Memuat…
          </p>
        ) : board.length === 0 ? (
          <p
            className="text-center text-sm"
            style={{ fontFamily: theme.bodyFont, color: theme.inkSoft }}
          >
            Belum ada skor. Jadilah yang pertama!
          </p>
        ) : (
          <ol
            className="max-h-44 overflow-y-auto overscroll-contain border-y"
            style={{ borderColor: theme.borderColor }}
          >
            {board.map((row, i) => {
              const mine = myKey !== "" && row.name.toLowerCase() === myKey;
              return (
                <li
                  key={`${row.name}-${i}`}
                  className="flex items-baseline gap-4 py-3 px-3 border-b last:border-b-0"
                  style={{
                    borderColor: theme.borderColor,
                    backgroundColor: mine
                      ? resolveGuestExperienceTheme({ templateId: theme.id }).subtleRowTint
                      : "transparent",
                  }}
                >
                  <span
                    className="w-6 tabular-nums"
                    style={{
                      fontFamily: theme.displayFont,
                      color: i === 0 ? theme.surfaceTint : theme.inkSoft,
                    }}
                  >
                    {i + 1}
                  </span>
                  <span
                    className="flex-1 truncate text-sm capitalize"
                    style={{ fontFamily: theme.bodyFont, color: theme.inkColor }}
                  >
                    {row.name}
                  </span>
                  <span
                    className="text-lg tabular-nums"
                    style={{ fontFamily: theme.displayFont, color: theme.inkColor }}
                  >
                    {row.score}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );

  return (
    <section
      id="game"
      data-kn-template-game={theme.id}
      className="relative overflow-hidden py-16 sm:py-20 px-5 sm:px-8 border-t"
      style={{
        backgroundColor: theme.sectionBg,
        borderColor: theme.borderColor,
      }}
    >
      <div className="max-w-md mx-auto">
        {headingContent}
        {disableMotion ? (
          innerContent
        ) : (
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={viewportOnce}
            variants={fadeUp}
            transition={easeOut}
          >
            {innerContent}
          </motion.div>
        )}
      </div>
    </section>
  );
}
