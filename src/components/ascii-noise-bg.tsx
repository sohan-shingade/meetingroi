"use client";

import { useEffect, useRef, useCallback } from "react";

function createNoise() {
  const p = new Uint8Array(512);
  const perm = new Uint8Array(256);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];

  function fade(t: number) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
  function lerp(a: number, b: number, t: number) {
    return a + t * (b - a);
  }
  function grad3(hash: number, x: number, y: number, z: number) {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return (h & 1 ? -u : u) + (h & 2 ? -v : v);
  }

  return function noise3D(x: number, y: number, z: number) {
    const X = Math.floor(x) & 255,
      Y = Math.floor(y) & 255,
      Z = Math.floor(z) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);
    const u = fade(x),
      v = fade(y),
      w = fade(z);
    const A = p[X] + Y,
      AA = p[A] + Z,
      AB = p[A + 1] + Z;
    const B = p[X + 1] + Y,
      BA = p[B] + Z,
      BB = p[B + 1] + Z;
    return (
      (lerp(
        lerp(
          lerp(grad3(p[AA], x, y, z), grad3(p[BA], x - 1, y, z), u),
          lerp(grad3(p[AB], x, y - 1, z), grad3(p[BB], x - 1, y - 1, z), u),
          v
        ),
        lerp(
          lerp(grad3(p[AA + 1], x, y, z - 1), grad3(p[BA + 1], x - 1, y, z - 1), u),
          lerp(grad3(p[AB + 1], x, y - 1, z - 1), grad3(p[BB + 1], x - 1, y - 1, z - 1), u),
          v
        ),
        w
      ) + 1) / 2
    );
  };
}

interface AsciiNoiseBgProps {
  opacity?: number;
  speed?: number;
  className?: string;
}

export function AsciiNoiseBg({ opacity = 0.15, speed = 0.0004, className = "" }: AsciiNoiseBgProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const noise = createNoise();
    const ramp = " .·:";
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const fontSize = 10;
    const cellW = fontSize * 0.6;
    const cellH = fontSize;
    let isVisible = !document.hidden;
    let frameToggle = false;

    function resize() {
      const parent = canvas!.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas!.width = w * dpr;
      canvas!.height = h * dpr;
      canvas!.style.width = w + "px";
      canvas!.style.height = h + "px";
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener("resize", resize);

    function onVisibilityChange() {
      isVisible = !document.hidden;
      if (isVisible) {
        animRef.current = requestAnimationFrame(render);
      } else {
        cancelAnimationFrame(animRef.current);
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    function render(time: number) {
      if (!isVisible) return;

      // Skip every other frame to render at ~30fps
      frameToggle = !frameToggle;
      if (frameToggle) {
        animRef.current = requestAnimationFrame(render);
        return;
      }

      const w = canvas!.width / dpr;
      const h = canvas!.height / dpr;
      const cols = Math.floor(w / cellW);
      const rows = Math.floor(h / cellH);
      const t = time * speed;

      ctx!.clearRect(0, 0, w, h);
      ctx!.font = `${fontSize}px 'JetBrains Mono', monospace`;
      ctx!.textBaseline = "top";

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const n = noise(x * 0.05, y * 0.05, t);
          const idx = Math.floor(n * (ramp.length - 1));
          const char = ramp[idx];
          if (char === " ") continue;

          const brightness = Math.floor(n * 80);
          ctx!.fillStyle = `rgba(${brightness}, ${brightness}, ${Math.floor(brightness * 1.1)}, ${opacity})`;
          ctx!.fillText(char, x * cellW, y * cellH);
        }
      }

      animRef.current = requestAnimationFrame(render);
    }

    animRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [opacity, speed]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 pointer-events-none ${className}`}
    />
  );
}
