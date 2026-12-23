"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { invitation } from "@/src/data/invitation";
import { calculateTimeRemaining, isValidIsoDate, type TimeRemaining } from "@/src/lib/countdown";
import { easeOut, fadeUp, viewportOnce } from "@/src/lib/motion";

function TimeUnit({
  value,
  label,
  delay,
}: {
  value: number;
  label: string;
  delay: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
      variants={fadeUp}
      transition={{ ...easeOut, delay }}
      className="flex flex-col items-center min-w-[72px] sm:min-w-[88px] md:min-w-[100px]"
    >
      <span className="font-display text-[clamp(2.75rem,7vw,5rem)] text-[var(--text-primary)] tabular-nums leading-none tracking-tight">
        {String(value).padStart(2, "0")}
      </span>
      <span className="eyebrow mt-4 md:mt-5">{label}</span>
    </motion.div>
  );
}

function Divider() {
  return (
    <span
      className="hidden sm:block w-px h-14 md:h-20 bg-[var(--border)] self-center shrink-0"
      aria-hidden="true"
    />
  );
}

export interface CountdownProps {
  dateISO?: string;
  displayDate?: string;
  timezone?: string;
  pastMessage?: string;
}

export function Countdown({
  dateISO = invitation.wedding.date,
  displayDate = invitation.wedding.displayDate,
  timezone = invitation.wedding.timezone,
  pastMessage = "Hari ini hari kami.",
}: CountdownProps = {}) {
  const [time, setTime] = useState<TimeRemaining | null>(() =>
    isValidIsoDate(dateISO) ? null : calculateTimeRemaining(dateISO, timezone)
  );

  useEffect(() => {
    const update = () => setTime(calculateTimeRemaining(dateISO, timezone));
    update();
    if (!isValidIsoDate(dateISO)) return undefined;
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [dateISO, timezone]);

  return (
    <section id="countdown" className="section bg-[var(--bg-secondary)]">
      <div className="section-inner">
        {time === null ? (
          <div className="h-28" aria-hidden="true" />
        ) : time.isUnset ? (
          <p className="text-center font-body text-sm text-[var(--text-tertiary)] py-4">
            Tanggal pernikahan belum diatur.
          </p>
        ) : time.isPast ? (
          <motion.p
            initial="hidden"
            whileInView="visible"
            viewport={viewportOnce}
            variants={fadeUp}
            transition={easeOut}
            className="text-center font-display text-2xl md:text-3xl text-[var(--text-primary)] italic"
          >
            {pastMessage || "Hari bahagia telah tiba."}
          </motion.p>
        ) : (
          <>
            <div
              className="flex flex-wrap justify-center items-start gap-x-8 sm:gap-x-0 sm:justify-between sm:max-w-xl md:max-w-2xl mx-auto"
              role="timer"
              aria-label="Hitung mundur menuju hari pernikahan"
            >
              <TimeUnit value={time.days} label="Hari" delay={0} />
              <Divider />
              <TimeUnit value={time.hours} label="Jam" delay={0.08} />
              <Divider />
              <TimeUnit value={time.minutes} label="Menit" delay={0.16} />
            </div>
            {displayDate && (
              <p className="eyebrow text-center mt-12 md:mt-16">
                {displayDate}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
