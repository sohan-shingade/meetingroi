"use client";

import { useEffect, useRef } from "react";

const TRAIL_CHARS = "$.:·+=×#@¢%&";

interface TrailParticle {
  x: number;
  y: number;
  char: string;
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  size: number;
}

export function AsciiCursorTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<TrailParticle[]>([]);
  const mouseRef = useRef({ x: -100, y: -100, lastX: -100, lastY: -100 });
  const frameCountRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isVisible = !document.hidden;
    let lastMouseTime = 0;

    function resize() {
      canvas!.width = window.innerWidth * dpr;
      canvas!.height = window.innerHeight * dpr;
      canvas!.style.width = window.innerWidth + "px";
      canvas!.style.height = window.innerHeight + "px";
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    function onMouseMove(e: MouseEvent) {
      const now = performance.now();
      if (now - lastMouseTime < 16) return; // throttle to ~60fps
      lastMouseTime = now;
      mouseRef.current.lastX = mouseRef.current.x;
      mouseRef.current.lastY = mouseRef.current.y;
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
    }
    window.addEventListener("mousemove", onMouseMove);

    function onVisibilityChange() {
      isVisible = !document.hidden;
      if (isVisible) {
        animRef.current = requestAnimationFrame(render);
      } else {
        cancelAnimationFrame(animRef.current);
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    function render() {
      if (!isVisible) return;

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx!.clearRect(0, 0, w, h);
      frameCountRef.current++;

      const { x, y, lastX, lastY } = mouseRef.current;
      const dx = x - lastX;
      const dy = y - lastY;
      const speed = Math.sqrt(dx * dx + dy * dy);

      // Spawn particles based on mouse movement speed — throttled
      if (speed > 3 && frameCountRef.current % 2 === 0 && x > 0) {
        const count = Math.min(Math.floor(speed / 12), 3);
        for (let i = 0; i < count; i++) {
          const t = i / Math.max(count, 1);
          particlesRef.current.push({
            x: lastX + dx * t + (Math.random() - 0.5) * 8,
            y: lastY + dy * t + (Math.random() - 0.5) * 8,
            char: TRAIL_CHARS[Math.floor(Math.random() * TRAIL_CHARS.length)],
            life: 1,
            maxLife: 0.6 + Math.random() * 0.5,
            vx: (Math.random() - 0.5) * 0.4,
            vy: Math.random() * 0.3 + 0.1, // slight downward drift
            size: 10 + Math.random() * 4,
          });
        }
      }

      // Cap particles (use slice to avoid O(n) splices)
      if (particlesRef.current.length > 80) {
        particlesRef.current = particlesRef.current.slice(-80);
      }

      // Update + render — filter out dead particles via slice rebuild
      ctx!.font = `500 14px 'JetBrains Mono', monospace`;
      ctx!.textBaseline = "middle";
      ctx!.textAlign = "center";

      const alive: TrailParticle[] = [];
      for (let i = 0; i < particlesRef.current.length; i++) {
        const p = particlesRef.current[i];
        p.life -= 0.018 / p.maxLife;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.008; // micro gravity

        if (p.life <= 0) {
          continue;
        }

        alive.push(p);

        const alpha = p.life * 0.4; // keep it subtle
        const glow = p.life * 0.15;

        // Emerald glow layer
        ctx!.fillStyle = `rgba(52, 211, 153, ${glow})`;
        ctx!.font = `500 ${p.size + 4}px 'JetBrains Mono', monospace`;
        ctx!.fillText(p.char, p.x, p.y);

        // Main character
        ctx!.fillStyle = `rgba(52, 211, 153, ${alpha})`;
        ctx!.font = `500 ${p.size}px 'JetBrains Mono', monospace`;
        ctx!.fillText(p.char, p.x, p.y);
      }
      particlesRef.current = alive;

      animRef.current = requestAnimationFrame(render);
    }

    animRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 9999 }}
    />
  );
}
