"use client";

import Link from "next/link";
import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const NAV_ITEMS = [
  { label: "Home", href: "#top" },
  { label: "Why Vani", href: "#speaking-gap" },
  { label: "Features", href: "#meet-vani" },
  { label: "How It Works", href: "#how-it-works" },
] as const;

/**
 * Editorial top navigation header for Vani.
 */
export function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-hairline/80 bg-parchment/90 backdrop-blur-sm">
      <Container>
        <div className="flex h-16 items-center justify-between gap-4 sm:h-18">
          {/* Brand Wordmark */}
          <Link
            href="/"
            className="group inline-flex items-baseline gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-olive"
          >
            <span className="font-display text-2xl font-semibold tracking-[-0.03em] text-ink">
              Vani
            </span>
            <span className="hidden font-script text-xl text-terracotta transition-colors group-hover:text-olive lg:inline">
              own the room
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-5 md:flex lg:gap-7"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="whitespace-nowrap font-sans text-sm font-medium text-ink-secondary transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-olive"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <ThemeToggle />
            <ButtonLink
              href="#start-speaking"
              size="sm"
              className="hidden whitespace-nowrap sm:inline-flex"
            >
              Start Speaking
            </ButtonLink>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-elevated text-ink md:hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {mobileMenuOpen ? (
                  <>
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </>
                ) : (
                  <>
                    <path d="M4 7h16" />
                    <path d="M4 12h16" />
                    <path d="M4 17h16" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen ? (
          <nav
            id="mobile-nav"
            aria-label="Mobile navigation"
            className="flex flex-col gap-3 border-t border-hairline py-4 md:hidden"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-2 py-1.5 font-sans text-base font-medium text-ink-secondary transition-colors hover:bg-muted-surface hover:text-ink"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-1">
              <ButtonLink
                href="#start-speaking"
                size="md"
                className="w-full"
                onClick={() => setMobileMenuOpen(false)}
              >
                Start Speaking
              </ButtonLink>
            </div>
          </nav>
        ) : null}
      </Container>
    </header>
  );
}
