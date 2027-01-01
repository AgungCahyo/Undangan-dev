"use client";

import { MotionConfig } from "motion/react";
import { ThemeProvider } from "../hooks/useTheme";
import { ThemeSwitcher } from "@/src/components/ThemeSwitcher";
import { ToastProvider } from "@/src/components/ui/Toast";
import { ReactNode } from "react";

export function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          {children}
          <ThemeSwitcher />
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
