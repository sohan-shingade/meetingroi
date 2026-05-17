"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ParallaxSectionProps {
  children: ReactNode;
  speed?: number; // 0 = fixed, 1 = normal scroll, <1 = slower (parallax), >1 = faster
  className?: string;
  fade?: boolean; // fade in on scroll
}

export function ParallaxSection({
  children,
  speed = 0.5,
  className = "",
  fade = false,
}: ParallaxSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const inner = innerRef.current;
    if (!el || !inner) return;

    let ticking = false;
    let isOnScreen = true;

    // Use IntersectionObserver to track if element is visible
    const observer = new IntersectionObserver(
      ([entry]) => {
        isOnScreen = entry.isIntersecting;
      },
      { rootMargin: "100px" }
    );
    observer.observe(el);

    function update() {
      if (!el || !inner) return;

      // Skip calculation entirely when element is off-screen
      if (!isOnScreen) {
        ticking = false;
        return;
      }

      const rect = el.getBoundingClientRect();
      const windowH = window.innerHeight;

      // How far the section is from center of viewport (-1 to 1)
      const sectionCenter = rect.top + rect.height / 2;
      const viewportCenter = windowH / 2;
      const offset = (sectionCenter - viewportCenter) / windowH;

      // Parallax offset: difference from normal scroll speed
      const parallaxY = offset * (1 - speed) * 80;
      inner.style.transform = `translate3d(0, ${parallaxY}px, 0)`;

      // Fade effect based on visibility
      if (fade) {
        const visibility = 1 - Math.abs(offset) * 0.8;
        inner.style.opacity = String(Math.max(0.15, Math.min(1, visibility)));
      }

      ticking = false;
    }

    function onScroll() {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    update(); // initial position

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [speed, fade]);

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <div ref={innerRef} className="will-change-transform">
        {children}
      </div>
    </div>
  );
}
