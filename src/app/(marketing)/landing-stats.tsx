"use client";

import { useEffect, useRef, useState } from "react";
import { ScrambleText } from "@/components/scramble-text";

export function LandingStats() {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  // All stats sourced from published research
  const stats = [
    { value: "392h", label: "Avg hours/year per employee in meetings (Flowtrace 2025)" },
    { value: "$259B", label: "Lost annually to unproductive meetings in the US (HBR)" },
    { value: "71%", label: "Of senior managers say meetings are unproductive (HBR)" },
    { value: "11%", label: "Of meetings rated highly productive (Flowtrace 2025)" },
  ];

  return (
    <div ref={ref}>
      <p
        className="text-xs text-[#5a5a72] tracking-widest uppercase mb-8"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        The research is clear
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8">
        {stats.map((stat, i) => (
          <div key={stat.label}>
            <div className="text-4xl lg:text-5xl font-bold text-[#e8e8f0]">
              <ScrambleText
                text={stat.value}
                trigger={visible}
                delay={i * 200}
                speed={40}
              />
            </div>
            <p className="mt-2 text-xs text-[#5a5a72] leading-relaxed">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
