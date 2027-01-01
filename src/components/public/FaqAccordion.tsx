"use client";

import { MotionAccordion } from "@/src/components/ui/motion-primitives";

export interface FaqAccordionItem {
  q: string;
  a: string;
}

export function FaqAccordion({ items }: { items: readonly FaqAccordionItem[] }) {
  return (
    <MotionAccordion
      items={items.map((item, idx) => ({
        id: `faq-${idx}`,
        question: item.q,
        answer: <p>{item.a}</p>,
      }))}
    />
  );
}
