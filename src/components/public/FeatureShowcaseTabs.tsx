"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Camera, MessageCircleHeart, Music2, Palette, Send } from "lucide-react";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";

interface FeatureItem {
  id: "design" | "music" | "whatsapp" | "rsvp";
  number: string;
  label: string;
  title: string;
  description: string;
  icon: typeof Palette;
}

const FEATURES: readonly FeatureItem[] = [
  {
    id: "design",
    number: "01",
    label: "15 Karakter Desain",
    title: "Setiap undangan punya dunia visual sendiri",
    description:
      "Dari surat Prancis bersegel lilin, pavilion botanik kaca, hingga pendopo keraton. Ganti desain kapan saja tanpa mengetik ulang nama, jadwal, maupun galeri foto.",
    icon: Palette,
  },
  {
    id: "music",
    number: "02",
    label: "Musik & Lirik Hidup",
    title: "Lagu pengiring dengan lirik berjalan selaras",
    description:
      "Pilih lagu dari koleksi studio KalaNikah atau unggah MP3 kenangan Anda sendiri, lalu biarkan liriknya tampil halus mengikuti irama di layar tamu.",
    icon: Music2,
  },
  {
    id: "whatsapp",
    number: "03",
    label: "Tautan WhatsApp",
    title: "Sapaan hangat sesuai nama tiap tamu",
    description:
      "Tempel daftar tamu satu kali, sistem meracik tautan pribadi dan pesan pembuka sopan siap kirim ke WhatsApp tanpa salah ketik nama.",
    icon: Send,
  },
  {
    id: "rsvp",
    number: "04",
    label: "RSVP & PhotoWall",
    title: "Ucapan, kehadiran, dan foto venue dalam satu layar",
    description:
      "Pantau siapa saja yang hadir beserta jumlah kursi, sekaligus kumpulkan momen langsung dari kamera ponsel tamu lewat add-on PhotoBooth & PhotoWall.",
    icon: Camera,
  },
];

function FeatureVignette({ id }: { id: FeatureItem["id"] }) {
  if (id === "design") {
    return (
      <div className="relative h-full min-h-[340px] sm:min-h-[400px] flex items-center justify-center p-6 sm:p-8">
        <div className="relative w-full max-w-[380px] aspect-[4/3]">
          <div className="absolute -left-2 -bottom-3 w-[68%] aspect-[3/4] rounded-[12px] overflow-hidden border-4 border-[#f6f0e4] -rotate-6 kn-print-shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvePreviewImageUrl("/images/templates/thumb-the-riviera.jpg?v=20261230", 384)}
              alt="Pratinjau The Riviera"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute right-0 -top-2 w-[72%] aspect-[4/3] rounded-[12px] overflow-hidden border-4 border-[#f6f0e4] rotate-3 kn-print-shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvePreviewImageUrl("/images/templates/thumb-the-magazine.jpg?v=20261230", 640)}
              alt="Pratinjau The Magazine"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute left-1/2 -translate-x-1/2 bottom-0 w-[64%] rounded-[10px] bg-[#f6f0e4] text-[#1e1512] p-3.5 kn-print-shadow border border-[#dfcfba]">
            <p className="text-xs text-[#6e5e54]">15 desain aktif</p>
            <p className="font-display text-lg leading-tight mt-0.5">Data aman saat ganti tema</p>
          </div>
        </div>
      </div>
    );
  }

  if (id === "music") {
    return (
      <div className="relative h-full min-h-[340px] sm:min-h-[400px] flex items-center justify-center p-6 sm:p-8">
        <div className="w-full max-w-[360px] rounded-[16px] bg-[#244538] border border-[#3a6353] p-5 sm:p-6 text-[#f6f0e4] space-y-5 kn-print-shadow">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full overflow-hidden border-2 border-[#d4a54a] shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolvePreviewImageUrl("/assets/wedding/editorial-gold/cover.webp", 256)}
                alt="Sampul lagu pengiring"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#c2d0c7]">Sedang diputar</p>
              <p className="font-display text-2xl leading-tight truncate">Sampai Menua Bersama</p>
              <p className="text-xs text-[#d4a54a] mt-0.5">Koleksi Studio KalaNikah</p>
            </div>
          </div>

          <div className="space-y-2 py-3 border-y border-white/15 font-display italic text-xl leading-snug">
            <p className="text-[#c2d0c7]/60 text-base">Dan bila esok fajar menyapa...</p>
            <p className="text-[#f9e7bd]">Tanganmu tetap yang pertama kugenggam</p>
            <p className="text-[#c2d0c7]/60 text-base">Hingga waktu menua di sisi kita</p>
          </div>

          <div className="space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div className="h-full w-[58%] rounded-full bg-[#d4a54a]" />
            </div>
            <div className="flex justify-between text-xs text-[#c2d0c7] tabular-nums">
              <span>01:42</span>
              <span>03:18</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (id === "whatsapp") {
    return (
      <div className="relative h-full min-h-[340px] sm:min-h-[400px] flex items-center justify-center p-6 sm:p-8">
        <div className="w-full max-w-[360px] rounded-[16px] bg-[#f6f0e4] text-[#1e1512] p-5 space-y-4 kn-print-shadow">
          <div className="flex items-center justify-between border-b border-[#dfcfba] pb-3">
            <div>
              <p className="text-xs text-[#6e5e54]">Untuk Tamu</p>
              <p className="font-display text-xl">Bpk. Hendra &amp; Ibu Dewi</p>
            </div>
            <MessageCircleHeart size={20} className="text-[#193229]" aria-hidden="true" />
          </div>
          <div className="rounded-[12px] bg-[#e2efe4] border border-[#c3ddc8] p-4 text-sm leading-relaxed text-[#193229] space-y-2">
            <p>Assalamu&apos;alaikum Bpk. Hendra &amp; Ibu Dewi,</p>
            <p>
              Dengan segala hormat, kami mengundang Bapak/Ibu untuk hadir pada hari bahagia Nadia
              &amp; Dimas.
            </p>
            <p className="font-mono text-xs underline text-[#1f5c35] break-all">
              kalanikah.online/i/nadia-dimas?to=Hendra-Dewi
            </p>
          </div>
          <div className="flex items-center justify-between text-xs text-[#6e5e54]">
            <span>Tersalin otomatis per tamu</span>
            <span className="font-semibold text-[#5c1f24]">Siap kirim</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[340px] sm:min-h-[400px] flex items-center justify-center p-6 sm:p-8">
      <div className="w-full max-w-[380px] space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[12px] overflow-hidden border-2 border-[#f6f0e4] aspect-[4/3] -rotate-2 kn-print-shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvePreviewImageUrl("/images/templates/celebration-party-toast.webp", 384)}
              alt="Momen perayaan tamu"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="rounded-[12px] overflow-hidden border-2 border-[#f6f0e4] aspect-[4/3] rotate-2 kn-print-shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvePreviewImageUrl("/images/templates/celebration-cake.webp", 384)}
              alt="Kue pernikahan"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
        <div className="rounded-[14px] bg-[#f6f0e4] text-[#1e1512] p-4 space-y-2.5 kn-print-shadow">
          <div className="flex items-center justify-between border-b border-[#dfcfba] pb-2">
            <span className="text-xs font-semibold text-[#5c1f24]">Ucapan terbaru</span>
            <span className="text-xs text-[#6e5e54] tabular-nums">Hadir · 2 kursi</span>
          </div>
          <p className="font-display italic text-lg leading-snug">
            &ldquo;Selamat menempuh hidup baru, semoga selalu hangat dan saling menjaga.&rdquo;
          </p>
          <p className="text-xs text-[#6e5e54]">Raka &amp; Dinda · Sahabat kuliah</p>
        </div>
      </div>
    </div>
  );
}

export function FeatureShowcaseTabs() {
  const [activeId, setActiveId] = useState<FeatureItem["id"]>("design");
  const prefersReduced = useReducedMotion();

  return (
    <div className="grid gap-8 lg:gap-12 lg:grid-cols-12 items-center">
      <div className="lg:col-span-6 space-y-2">
        {FEATURES.map((item) => {
          const Icon = item.icon;
          const isActive = activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              aria-pressed={isActive}
              className={`w-full text-left rounded-[14px] p-4 sm:p-5 transition-colors border ${
                isActive
                  ? "bg-[#f6f0e4] text-[#1e1512] border-[#f6f0e4] kn-print-shadow"
                  : "bg-white/[0.04] text-[#f6f0e4] border-white/10 hover:bg-white/[0.09]"
              }`}
            >
              <div className="flex items-start gap-4">
                <span
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    isActive ? "bg-[#5c1f24] text-[#fdf8f1]" : "bg-white/10 text-[#e8c67c]"
                  }`}
                >
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`tabular-nums font-semibold ${
                        isActive ? "text-[#8c5a2b]" : "text-[#d4a54a]"
                      }`}
                    >
                      {item.number}
                    </span>
                    <span className={isActive ? "text-[#6e5e54]" : "text-[#c2d0c7]"}>
                      {item.label}
                    </span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl leading-snug">{item.title}</h3>
                  {isActive ? (
                    <p className="text-sm leading-relaxed text-[#4a3d35] pt-1">
                      {item.description}
                    </p>
                  ) : null}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="lg:col-span-6 relative rounded-[20px] bg-[#142720] border border-white/10 overflow-hidden">
        {/* Subtle pressed fern accent */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/templates/garden-fern-corner.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-6 -right-6 w-40 opacity-20 rotate-180"
        />
        <AnimatePresence mode="wait">
          <motion.div
            key={activeId}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10"
          >
            <FeatureVignette id={activeId} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
