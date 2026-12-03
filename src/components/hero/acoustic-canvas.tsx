"use client";

import { useEffect, useRef } from "react";

interface AcousticCanvasProps {
  paused?: boolean;
  originRatioX?: number;
  originRatioY?: number;
}

/**
 * Renders subtle concentric acoustic ripples radiating from the speaker's microphone.
 * Automatically adapts to Vintage Paper / Midnight Editorial CSS tokens and reduced motion.
 */
export function AcousticCanvas({
  paused = false,
  originRatioX = 0.16,
  originRatioY = 0.5,
}: AcousticCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduceMotion = motionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let animationId = 0;
    let startTime = performance.now();

    const readThemeColors = () => {
      const styles = getComputedStyle(document.documentElement);
      return {
        olive: styles.getPropertyValue("--accent-olive").trim() || "#777B4A",
        terracotta:
          styles.getPropertyValue("--accent-terracotta").trim() || "#C58D64",
      };
    };

    let colors = readThemeColors();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (now: number) => {
      if (width === 0 || height === 0) return;
      ctx.clearRect(0, 0, width, height);

      const ox = width * originRatioX;
      const oy = height * originRatioY;
      const maxRadius = Math.hypot(width - ox, height) * 0.92;
      const elapsed = reduceMotion || paused ? 1.8 : (now - startTime) / 1000;

      const waveCount = 5;
      for (let i = 0; i < waveCount; i += 1) {
        const progress = ((elapsed * 0.18 + i / waveCount) % 1 + 1) % 1;
        const radius = 28 + progress * maxRadius;
        const alpha = (1 - progress) * 0.18;

        ctx.beginPath();
        ctx.arc(ox, oy, radius, -Math.PI * 0.38, Math.PI * 0.38);
        ctx.strokeStyle = i % 2 === 0 ? colors.olive : colors.terracotta;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = i % 2 === 0 ? 1.25 : 1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      drawFrame(now);
      if (!reduceMotion && !paused) {
        animationId = window.requestAnimationFrame(tick);
      }
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reduceMotion = event.matches;
      window.cancelAnimationFrame(animationId);
      drawFrame(performance.now());
      if (!reduceMotion && !paused) {
        startTime = performance.now();
        animationId = window.requestAnimationFrame(tick);
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      drawFrame(performance.now());
    });
    resizeObserver.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      colors = readThemeColors();
      drawFrame(performance.now());
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    motionQuery.addEventListener("change", handleMotionChange);

    resize();
    drawFrame(performance.now());
    if (!reduceMotion && !paused) {
      animationId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, [paused, originRatioX, originRatioY]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
