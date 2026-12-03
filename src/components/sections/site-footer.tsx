import Link from "next/link";
import { Container } from "@/components/ui/container";

const FOOTER_SECTIONS = [
  { label: "Home", href: "#top" },
  { label: "Why Vani", href: "#speaking-gap" },
  { label: "Meet Vani", href: "#meet-vani" },
  { label: "How It Works", href: "#how-it-works" },
] as const;

const FOOTER_MODES = [
  { label: "Practice Mode", href: "#practice-mode" },
  { label: "Presentation Mode", href: "#presentation-mode" },
  { label: "Impromptu Mode", href: "#impromptu-mode" },
  { label: "Performance Insights", href: "#performance-insights" },
] as const;

/**
 * Section 9 — Editorial Site Footer.
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-parchment py-12 sm:py-16">
      <Container>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <Link
              href="/"
              className="inline-flex items-baseline gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-olive"
            >
              <span className="font-display text-2xl font-semibold tracking-[-0.03em] text-ink">
                Vani
              </span>
              <span className="font-script text-xl text-terracotta">
                own the room
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-secondary">
              An AI-powered public-speaking coach built for speeches,
              presentations, audience Q&amp;A, and impromptu clarity.
            </p>
            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-olive">
              Find your voice. Own the room.
            </p>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              Navigation
            </p>
            <ul className="mt-3 space-y-2.5">
              {FOOTER_SECTIONS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-sm text-ink-secondary transition-colors hover:text-ink"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Product Modes */}
          <div className="md:col-span-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              Speaking Studio
            </p>
            <ul className="mt-3 space-y-2.5">
              {FOOTER_MODES.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-sm text-ink-secondary transition-colors hover:text-ink"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-hairline pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-xs text-ink-muted">
            © 2026 Vani. All rights reserved.
          </p>
          <p className="font-mono text-[11px] text-ink-muted">
            AI Public Speaking Coach · Product Preview
          </p>
        </div>
      </Container>
    </footer>
  );
}
