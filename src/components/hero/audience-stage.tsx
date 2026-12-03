"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { AcousticCanvas } from "@/components/hero/acoustic-canvas";
import { AudienceCrowdLayer } from "@/components/hero/audience-crowd-layer";
import {
  AUDIENCE_MEMBERS,
  AUDIENCE_MOMENTS,
  SPEAKER_ORIGIN,
} from "@/components/hero/audience-data";

const WAVE_BARS = [0.45, 0.85, 0.6, 1, 0.5];

const INTERACTIVE_MEMBER_MAP = new Map(
  AUDIENCE_MOMENTS.map((moment, idx) => [moment.memberId, idx]),
);

/**
 * Interactive animated audience stage illustrating a speaker connecting with
 * an engaged room via voice signals, live reactions, and transcript telemetry.
 */
export function AudienceStage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % AUDIENCE_MOMENTS.length);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  const activeMoment = AUDIENCE_MOMENTS[activeIndex];
  const activeMember = useMemo(
    () =>
      AUDIENCE_MEMBERS.find((m) => m.id === activeMoment.memberId) ??
      AUDIENCE_MEMBERS[0],
    [activeMoment.memberId],
  );

  // Curved acoustic arc from the speaker's microphone to the highlighted listener
  const signalPath = useMemo(() => {
    const sx = SPEAKER_ORIGIN.x + 18;
    const sy = SPEAKER_ORIGIN.y - 6;
    const tx = activeMember.x;
    const ty = activeMember.y - 16;
    const cx = (sx + tx) * 0.5;
    const cy = Math.min(sy, ty) - 48;
    return `M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}`;
  }, [activeMember]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        id="audience-stage"
        className="relative overflow-hidden rounded-3xl border border-hairline bg-elevated shadow-[var(--shadow-editorial)]"
      >
        {/* Subtle paper grid */}
        <div
          aria-hidden="true"
          className="editorial-paper-grid pointer-events-none absolute inset-0 opacity-60"
        />

        {/* Top Stage Bar */}
        <div className="relative z-10 flex items-center justify-between gap-3 border-b border-hairline/80 bg-elevated/80 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-terracotta"
              aria-hidden="true"
            />
            <span className="truncate font-mono text-[11px] uppercase tracking-[0.14em] text-ink-secondary">
              Room Simulation · 16 Listeners
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              aria-label={isPaused ? "Resume stage animation" : "Pause stage animation"}
              className="rounded-full border border-hairline bg-parchment/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-secondary transition-colors hover:border-border-strong hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive"
            >
              {isPaused ? "Play" : "Pause"}
            </button>
          </div>
        </div>

        {/* Main Animated Stage */}
        <div className="relative h-[300px] sm:h-[360px] lg:h-[400px] w-full">
          <AcousticCanvas paused={isPaused} />

          {/* Floating Audience Reaction / Question Pill */}
          <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex justify-end sm:inset-x-6 sm:top-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeMoment.id}
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-[270px] rounded-2xl border border-border-strong/70 bg-parchment/95 px-3.5 py-2.5 shadow-sm sm:max-w-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-terracotta/15 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-terracotta">
                    {activeMoment.badge}
                  </span>
                  <span className="font-mono text-[10px] text-ink-muted">
                    Seat {activeMember.id.toUpperCase()}
                  </span>
                </div>
                <p className="mt-1.5 font-sans text-xs font-medium text-ink sm:text-sm">
                  {activeMoment.reaction}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* SVG Stage: Speaker + Voice Signal + Audience Crowd */}
          <svg
            viewBox="0 0 760 400"
            role="img"
            aria-label="Animated illustration of a speaker delivering a talk to an engaged audience with live acoustic signals"
            className="relative z-10 h-full w-full select-none"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Stage Floor Arcs */}
            <path
              d="M 245 78 Q 210 214 245 352"
              fill="none"
              stroke="var(--border-hairline)"
              strokeWidth="1.25"
              strokeDasharray="4 5"
            />
            <path
              d="M 372 64 Q 332 214 372 364"
              fill="none"
              stroke="var(--border-hairline)"
              strokeWidth="1"
            />
            <path
              d="M 494 56 Q 452 214 494 372"
              fill="none"
              stroke="var(--border-hairline)"
              strokeWidth="1"
            />

            {/* Speaker & Lectern Focal Point */}
            <g transform={`translate(${SPEAKER_ORIGIN.x}, ${SPEAKER_ORIGIN.y})`}>
              {/* Soft spotlight halo */}
              <circle
                cx="0"
                cy="4"
                r="52"
                fill="var(--accent-olive)"
                opacity="0.1"
              />
              <circle
                cx="0"
                cy="4"
                r="34"
                fill="var(--accent-terracotta)"
                opacity="0.12"
              />

              {/* Lectern */}
              <path
                d="M -22 18 L 16 14 L 12 58 L -18 58 Z"
                fill="var(--surface-muted)"
                stroke="var(--border-strong)"
                strokeWidth="1.5"
              />
              {/* Microphone */}
              <path
                d="M 8 14 L 20 -2"
                stroke="var(--ink-primary)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="22" cy="-4" r="3.5" fill="var(--accent-terracotta)" />

              {/* Speaker Head & Shoulders */}
              <circle
                cx="-6"
                cy="-22"
                r="12"
                fill="var(--ink-primary)"
              />
              <path
                d="M -24 18 C -24 -4, 12 -4, 12 18 Z"
                fill="var(--accent-olive)"
              />

              {/* Live Voice Waveform beside Speaker */}
              <g transform="translate(-54, -14)">
                {WAVE_BARS.map((heightRatio, idx) => (
                  <motion.rect
                    key={idx}
                    x={idx * 6}
                    y={-12 * heightRatio}
                    width="3"
                    height={24 * heightRatio}
                    rx="1.5"
                    fill="var(--accent-terracotta)"
                    animate={
                      isPaused
                        ? { scaleY: heightRatio }
                        : { scaleY: [0.4, 1, 0.55, 0.9, 0.4] }
                    }
                    transition={{
                      duration: 1.4,
                      repeat: Infinity,
                      delay: idx * 0.14,
                      ease: "easeInOut",
                    }}
                    style={{ transformOrigin: "center" }}
                  />
                ))}
              </g>
            </g>

            {/* Travelling Voice Signal Arc */}
            <motion.path
              key={`arc-${activeMoment.id}`}
              d={signalPath}
              fill="none"
              stroke="var(--accent-terracotta)"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeDasharray="6 6"
              initial={{ pathLength: 0, opacity: 0.2 }}
              animate={{ pathLength: 1, opacity: 0.85 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            />

            {/* Highlighted Listener Pulse Ring */}
            <motion.circle
              key={`halo-${activeMember.id}`}
              cx={activeMember.x}
              cy={activeMember.y - 6}
              r="26"
              fill="none"
              stroke="var(--accent-terracotta)"
              strokeWidth="1.75"
              initial={{ scale: 0.7, opacity: 0 }}
              animate={
                isPaused
                  ? { scale: 1, opacity: 0.7 }
                  : { scale: [0.85, 1.15, 0.95], opacity: [0.8, 0.25, 0.7] }
              }
              transition={{
                duration: 2.2,
                repeat: isPaused ? 0 : Infinity,
                ease: "easeInOut",
              }}
            />

            {/* Audience Crowd Members */}
            <AudienceCrowdLayer
              members={AUDIENCE_MEMBERS}
              activeMemberId={activeMember.id}
              interactiveMemberMap={INTERACTIVE_MEMBER_MAP}
              onSelectMoment={setActiveIndex}
              paused={isPaused}
            />
          </svg>
        </div>

        {/* Bottom Floating-Style Transcript & Telemetry Strip */}
        <div className="relative z-20 border-t border-hairline/80 bg-parchment/90 px-4 py-3.5 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                Live Speech Snippet
              </p>
              <AnimatePresence mode="wait">
                <motion.p
                  key={activeMoment.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.24 }}
                  className="mt-0.5 font-sans text-sm italic leading-snug text-ink sm:text-[15px]"
                >
                  &ldquo;{activeMoment.transcript}&rdquo;
                </motion.p>
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <div className="flex items-center gap-2 font-mono text-xs text-olive">
                <span>{activeMoment.pace}</span>
                <span className="text-ink-muted" aria-hidden="true">
                  ·
                </span>
                <span className="text-terracotta">{activeMoment.clarity}</span>
              </div>

              {/* Seat Selector Dots */}
              <div
                className="flex items-center gap-1.5"
                role="tablist"
                aria-label="Audience moments"
              >
                {AUDIENCE_MOMENTS.map((moment, index) => {
                  const selected = index === activeIndex;
                  return (
                    <button
                      key={moment.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`Show ${moment.badge.toLowerCase()} moment`}
                      onClick={() => setActiveIndex(index)}
                      className={`h-2 rounded-full transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive ${
                        selected
                          ? "w-5 bg-terracotta"
                          : "w-2 bg-border-strong hover:bg-olive-soft"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
