"use client";

import { ThemeProvider } from "../hooks/useTheme";
import { ThemeSwitcher } from "@/src/components/ThemeSwitcher";
import { ToastProvider } from "@/src/components/ui/Toast";
import { ReactNode } from "react";

export function ClientLayout({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        {children}
        <ThemeSwitcher />
      </ToastProvider>
    </ThemeProvider>
  );
}
