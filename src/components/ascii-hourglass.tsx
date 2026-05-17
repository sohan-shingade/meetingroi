"use client";

import { useEffect, useRef, useCallback } from "react";

// Compact 3D Perlin noise — inline, no external deps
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
          lerp(
            grad3(p[AA + 1], x, y, z - 1),
            grad3(p[BA + 1], x - 1, y, z - 1),
            u
          ),
          lerp(
            grad3(p[AB + 1], x, y - 1, z - 1),
            grad3(p[BB + 1], x - 1, y - 1, z - 1),
            u
          ),
          v
        ),
        w
      ) +
        1) /
      2
    );
  };
}

// Hourglass shape: returns 0-1 (0 = outside, 1 = center)
function hourglassShape(
  nx: number,
  ny: number
): number {
  // nx, ny in range [-1, 1] from center
  const absY = Math.abs(ny);
  // Hourglass profile: wide at top/bottom, narrow at center
  // Using hyperbolic shape: x boundary = a * cosh(b * y) normalized
  const waist = 0.08; // narrow center
  const bulge = 0.42; // wide top/bottom
  const steepness = 2.8;
  const maxWidth = waist + (bulge - waist) * Math.pow(absY, steepness) / Math.pow(1, steepness);

  const dist = Math.abs(nx);
  if (dist > maxWidth + 0.05) return 0;
  if (dist > maxWidth) return 1 - (dist - maxWidth) / 0.05; // soft edge
  return 1;
}

// $ particle system
interface Particle {
  x: number;
  y: number;
  vy: number;
  vx: number;
  life: number;
  char: string;
}

const DOLLAR_CHARS = ["$", "$", "$", "¢", "$", "$"];

export function AsciiHourglass() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const particlesRef = useRef<Particle[]>([]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const noise = createNoise();
    const charRamp = " .·:+=×$#@";
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let fontSize = 14;
    let cellW = fontSize * 0.6;
    let cellH = fontSize;
    let cols = 0;
    let rows = 0;
    let particles: Particle[] = particlesRef.current;
    let isVisible = !document.hidden;

    function resize() {
      const parent = canvas!.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas!.width = w * dpr;
      canvas!.height = h * dpr;
      canvas!.style.width = w + "px";
      canvas!.style.height = h + "px";
      ctx!.scale(dpr, dpr);

      // Responsive font size
      fontSize = w < 640 ? 10 : w < 1024 ? 12 : 14;
      cellW = fontSize * 0.6;
      cellH = fontSize;
      cols = Math.floor(w / cellW);
      rows = Math.floor(h / cellH);
    }

    resize();
    const resizeHandler = () => resize();
    window.addEventListener("resize", resizeHandler);

    function onVisibilityChange() {
      isVisible = !document.hidden;
      if (isVisible) {
        animRef.current = requestAnimationFrame(render);
      } else {
        cancelAnimationFrame(animRef.current);
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Spawn particles in the top chamber
    function spawnParticle() {
      if (particles.length > 60) return;
      const cx = 0.5;
      const spread = 0.15;
      particles.push({
        x: cx + (Math.random() - 0.5) * spread,
        y: 0.15 + Math.random() * 0.15,
        vy: 0.0003 + Math.random() * 0.0003,
        vx: (Math.random() - 0.5) * 0.0001,
        life: 1,
        char: DOLLAR_CHARS[Math.floor(Math.random() * DOLLAR_CHARS.length)],
      });
    }

    function render(time: number) {
      if (!isVisible) return;

      const w = canvas!.width / dpr;
      const h = canvas!.height / dpr;

      ctx!.fillStyle = "#0a0a18";
      ctx!.fillRect(0, 0, w, h);
      ctx!.font = `${fontSize}px 'JetBrains Mono', 'Fira Code', 'Consolas', monospace`;
      ctx!.textBaseline = "top";

      const t = time * 0.0003;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      // Render noise field with hourglass mask
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const nx = (x / cols) * 2 - 1; // -1 to 1
          const ny = (y / rows) * 2 - 1; // -1 to 1

          // Hourglass shape mask
          const hg = hourglassShape(nx, ny);
          if (hg <= 0.01) continue; // skip outside hourglass entirely

          // Mouse warp: offset noise coords near mouse
          const dx = x / cols - mx;
          const dy = y / rows - my;
          const mouseDist = Math.sqrt(dx * dx + dy * dy);
          const warp = Math.max(0, 1 - mouseDist * 4) * 0.3;
          const wx = dx * warp;
          const wy = dy * warp;

          const noiseVal = noise(
            (x / cols + wx) * 3,
            (y / rows + wy) * 3,
            t
          );

          // Combine noise with hourglass mask
          const brightness = noiseVal * hg;
          const charIdx = Math.floor(brightness * (charRamp.length - 1));
          const char = charRamp[Math.min(charIdx, charRamp.length - 1)];

          if (char === " ") continue;

          // Color: cool white with slight blue tint, brighter near center
          const b = Math.floor(brightness * 255);
          const r = Math.floor(b * 0.9);
          const g = Math.floor(b * 0.92);
          const blue = Math.min(255, Math.floor(b * 1.1));
          ctx!.fillStyle = `rgb(${r},${g},${blue})`;
          ctx!.fillText(char, x * cellW, y * cellH);
        }
      }

      // Hourglass frame outline (subtle)
      ctx!.strokeStyle = "rgba(52, 211, 153, 0.22)";
      ctx!.lineWidth = 1;
      ctx!.beginPath();
      const centerX = w / 2;
      const centerY = h / 2;
      const frameH = h * 0.82;
      const frameW = w * 0.42;
      const waistW = w * 0.04;
      // Top to waist (right side)
      ctx!.moveTo(centerX + frameW / 2, centerY - frameH / 2);
      ctx!.bezierCurveTo(
        centerX + frameW / 2, centerY - frameH * 0.15,
        centerX + waistW, centerY - frameH * 0.05,
        centerX + waistW, centerY
      );
      // Waist to bottom (right side)
      ctx!.bezierCurveTo(
        centerX + waistW, centerY + frameH * 0.05,
        centerX + frameW / 2, centerY + frameH * 0.15,
        centerX + frameW / 2, centerY + frameH / 2
      );
      ctx!.stroke();
      // Mirror left side
      ctx!.beginPath();
      ctx!.moveTo(centerX - frameW / 2, centerY - frameH / 2);
      ctx!.bezierCurveTo(
        centerX - frameW / 2, centerY - frameH * 0.15,
        centerX - waistW, centerY - frameH * 0.05,
        centerX - waistW, centerY
      );
      ctx!.bezierCurveTo(
        centerX - waistW, centerY + frameH * 0.05,
        centerX - frameW / 2, centerY + frameH * 0.15,
        centerX - frameW / 2, centerY + frameH / 2
      );
      ctx!.stroke();
      // Top and bottom bars
      ctx!.beginPath();
      ctx!.moveTo(centerX - frameW / 2 - 10, centerY - frameH / 2);
      ctx!.lineTo(centerX + frameW / 2 + 10, centerY - frameH / 2);
      ctx!.moveTo(centerX - frameW / 2 - 10, centerY + frameH / 2);
      ctx!.lineTo(centerX + frameW / 2 + 10, centerY + frameH / 2);
      ctx!.stroke();

      // Spawn and update $ particles
      if (Math.random() < 0.15) spawnParticle();

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        // Gravity + funnel toward center
        p.vy += 0.00004; // gravity
        const pullX = (0.5 - p.x) * 0.002;
        p.vx += pullX;

        // Accelerate through the neck
        const distFromCenter = Math.abs(p.y - 0.5);
        if (distFromCenter < 0.1) {
          p.vy *= 1.02;
          p.vx *= 0.95; // constrain horizontally at neck
        }

        p.x += p.vx;
        p.y += p.vy;

        // Remove if past bottom
        if (p.y > 0.88 || p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        // Slow down and pile up at bottom
        if (p.y > 0.75) {
          p.vy *= 0.92;
          p.life -= 0.02;
        }

        // Render $ particle
        const px = p.x * w;
        const py = p.y * h;
        const alpha = Math.min(1, p.life);

        // Emerald green glow for $ signs
        ctx!.fillStyle = `rgba(52, 211, 153, ${alpha})`;
        ctx!.font = `bold ${fontSize + 2}px 'JetBrains Mono', monospace`;
        ctx!.fillText(p.char, px, py);

        // Subtle glow
        ctx!.fillStyle = `rgba(52, 211, 153, ${alpha * 0.3})`;
        ctx!.fillText(p.char, px - 1, py);
        ctx!.fillText(p.char, px + 1, py);
      }

      // Reset font for next frame
      ctx!.font = `${fontSize}px 'JetBrains Mono', 'Fira Code', 'Consolas', monospace`;

      animRef.current = requestAnimationFrame(render);
    }

    animRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resizeHandler);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <div
      onMouseMove={handleMouseMove}
      className="absolute inset-0 overflow-hidden"
      style={{ zIndex: 0 }}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      {/* Scanlines overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 4px)",
        }}
      />
      {/* Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 40%, rgba(5,5,16,0.7) 100%)",
        }}
      />
    </div>
  );
}
