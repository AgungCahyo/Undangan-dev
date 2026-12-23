"use client";

import { motion, AnimatePresence } from "motion/react";
import { groomFirstName, brideNickname } from "@/src/data/couple";
import { useMemo, useState } from "react";
import { invitation } from "@/src/data/invitation";
import { SectionHeader } from "@/src/components/ui/SectionHeader";

type Owner = "groom" | "bride";

export interface DigitalGiftMethod {
  id: string;
  owner: Owner;
  type: "bank" | "ewallet";
  label: string;
  accountNumber: string;
  accountHolder: string;
}

export interface DigitalGiftProps {
  sectionLabel?: string;
  note?: string;
  revealedSubtitle?: string;
  brideLabel?: string;
  groomLabel?: string;
  methods?: DigitalGiftMethod[];
}

export function DigitalGift({
  sectionLabel = "Tanda Kasih",
  note = invitation.gift.note,
  revealedSubtitle = "Jika berkenan memberikan tanda kasih, berikut rekening kami.",
  brideLabel = brideNickname,
  groomLabel = groomFirstName,
  methods: methodsProp,
}: DigitalGiftProps = {}) {
  const allMethods: DigitalGiftMethod[] = methodsProp ?? invitation.gift.methods;

  const owners: { id: Owner; name: string }[] = [
    { id: "bride", name: brideLabel },
    { id: "groom", name: groomLabel },
  ];

  const [isRevealed, setIsRevealed] = useState(false);
  const [activeOwner, setActiveOwner] = useState<Owner>("bride");
  const [copied, setCopied] = useState<"bank" | "ewallet" | null>(null);

  const methods = useMemo(
    () => allMethods.filter((m) => m.owner === activeOwner),
    [allMethods, activeOwner]
  );

  const bank = methods.find((m) => m.type === "bank");
  const ewallet = methods.find((m) => m.type === "ewallet");
  const ewalletLabels = methods
    .filter((m) => m.type === "ewallet")
    .map((m) => m.label)
    .join(" · ");

  const handleCopy = async (value: string, key: "bank" | "ewallet") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(null), 2500);
    } catch {
      setCopied(null);
    }
  };

  return (
    <section id="gift" className="section bg-[var(--bg-primary)]">
      <div className="section-inner max-w-xl">
        <AnimatePresence mode="wait">
          {!isRevealed ? (
            <motion.div
              key="teaser"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
              className="text-center"
            >
              <SectionHeader label={sectionLabel} />
              {note && (
                <p className="font-body text-sm md:text-base text-[var(--text-secondary)] leading-relaxed max-w-sm mx-auto mb-10">
                  {note}
                </p>
              )}
              <button
                type="button"
                onClick={() => setIsRevealed(true)}
                className="btn-editorial"
              >
                Lihat Rekening
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
            >
              <SectionHeader
                label={sectionLabel}
                subtitle={revealedSubtitle}
              />

              {allMethods.length === 0 ? (
                <p className="font-body text-xs text-center text-[var(--text-tertiary)] py-6">
                  Informasi rekening belum ditambahkan.
                </p>
              ) : (
                <>
                  <div
                    role="tablist"
                    aria-label="Pilih mempelai"
                    className="flex items-center justify-center gap-10 mb-12 md:mb-14"
                  >
                    {owners.map((owner) => {
                      const isActive = owner.id === activeOwner;
                      return (
                        <button
                          key={owner.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => {
                            setActiveOwner(owner.id);
                            setCopied(null);
                          }}
                          className={`text-[11px] tracking-[0.2em] uppercase font-body pb-1 border-b transition-colors ${
                            isActive
                              ? "text-[var(--text-primary)] border-[var(--text-primary)]"
                              : "text-[var(--text-tertiary)] border-transparent hover:text-[var(--text-secondary)]"
                          }`}
                        >
                          {owner.name || (owner.id === "bride" ? "Mempelai Wanita" : "Mempelai Pria")}
                        </button>
                      );
                    })}
                  </div>

                  {bank && (
                    <div className="text-center py-8 border-t border-[var(--border-subtle)]">
                      <p className="eyebrow mb-3">{bank.label}</p>
                      <p className="font-body text-xl md:text-2xl text-[var(--text-primary)] tracking-[0.08em] tabular-nums mb-2">
                        {bank.accountNumber}
                      </p>
                      <p className="font-display text-lg md:text-xl text-[var(--text-primary)] mb-5">
                        {bank.accountHolder}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy(bank.accountNumber, "bank")}
                        className="btn-editorial"
                      >
                        {copied === "bank" ? "Tersalin" : "Salin Nomor"}
                      </button>
                    </div>
                  )}

                  {ewallet && (
                    <div className="text-center py-8 border-t border-b border-[var(--border-subtle)]">
                      <p className="eyebrow mb-3">{ewalletLabels}</p>
                      <p className="font-body text-xl md:text-2xl text-[var(--text-primary)] tracking-[0.08em] tabular-nums mb-2">
                        {ewallet.accountNumber}
                      </p>
                      <p className="font-display text-lg md:text-xl text-[var(--text-primary)] mb-5">
                        {ewallet.accountHolder}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy(ewallet.accountNumber, "ewallet")}
                        className="btn-editorial"
                      >
                        {copied === "ewallet" ? "Tersalin" : "Salin Nomor"}
                      </button>
                    </div>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => setIsRevealed(false)}
                className="mx-auto mt-10 block btn-editorial text-[var(--text-tertiary)] border-[var(--text-tertiary)]"
              >
                Sembunyikan
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
