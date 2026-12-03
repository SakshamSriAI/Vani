"use client";

import { useEffect, useState } from "react";

type ThemeMode = "vintage-paper" | "midnight-editorial";

const STORAGE_KEY = "vani-theme";

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "vintage-paper";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "vintage-paper" || stored === "midnight-editorial") {
    return stored;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "midnight-editorial"
    : "vintage-paper";
}

/**
 * Accessible theme switcher between Vintage Paper (light) and Midnight Editorial (dark).
 * Defers theme label rendering until mount to avoid hydration mismatches.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeMode | null>(null);

  useEffect(() => {
    const initial = getInitialTheme();
    document.documentElement.setAttribute("data-theme", initial);
    // Sync client-only theme state after mount to prevent SSR/CSR hydration mismatch
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(initial);
  }, []);

  const toggleTheme = () => {
    const next: ThemeMode =
      theme === "midnight-editorial" ? "vintage-paper" : "midnight-editorial";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem(STORAGE_KEY, next);
  };

  const isDark = theme === "midnight-editorial";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        isDark
          ? "Switch to Vintage Paper light theme"
          : "Switch to Midnight Editorial dark theme"
      }
      title={isDark ? "Vintage Paper" : "Midnight Editorial"}
      className="inline-flex h-9 items-center gap-2 rounded-full border border-hairline bg-elevated px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-secondary transition-colors hover:border-border-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive cursor-pointer"
    >
      {isDark ? (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      )}
      <span className="hidden sm:inline">
        {theme === null ? "Theme" : isDark ? "Midnight" : "Paper"}
      </span>
    </button>
  );
}
