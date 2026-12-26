"use client";

import { useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";

const noopSubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

/**
 * Hydration-safe wrapper around Motion's `useReducedMotion`.
 * Returns `false` during SSR and the initial client hydration pass so server HTML
 * and client inline styles/attributes stay identical, then immediately reflects
 * the user's `prefers-reduced-motion` preference after hydration completes.
 */
export function useHydratedReducedMotion(): boolean {
  const isHydrated = useSyncExternalStore(
    noopSubscribe,
    getClientHydrated,
    getServerHydrated
  );
  const systemReducedMotion = useReducedMotion();
  return isHydrated ? Boolean(systemReducedMotion) : false;
}
