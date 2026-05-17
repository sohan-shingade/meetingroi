"use client";

import { useEffect, useState, useRef } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789$#@!%&*";

interface ScrambleTextProps {
  text: string;
  className?: string;
  delay?: number;
  speed?: number;
  trigger?: boolean;
}

export function ScrambleText({
  text,
  className = "",
  delay = 0,
  speed = 30,
  trigger = true,
}: ScrambleTextProps) {
  const [display, setDisplay] = useState("");
  const [started, setStarted] = useState(false);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (!trigger) {
      setDisplay(text.replace(/./g, " "));
      return;
    }

    const timer = setTimeout(() => setStarted(true), delay);
    return () => clearTimeout(timer);
  }, [trigger, delay, text]);

  useEffect(() => {
    if (!started) return;

    let iteration = 0;
    const maxIterations = text.length * 3;

    const tick = () => {
      setDisplay(
        text
          .split("")
          .map((char, i) => {
            if (char === " ") return " ";
            // Characters resolve left-to-right with stagger
            const resolveAt = i * 2;
            if (iteration >= resolveAt + 4) return char; // locked
            if (iteration >= resolveAt)
              return Math.random() > 0.5
                ? char
                : CHARS[Math.floor(Math.random() * CHARS.length)];
            return CHARS[Math.floor(Math.random() * CHARS.length)];
          })
          .join("")
      );

      iteration++;
      if (iteration < maxIterations) {
        frameRef.current = window.setTimeout(tick, speed);
      } else {
        setDisplay(text);
      }
    };

    tick();
    return () => window.clearTimeout(frameRef.current);
  }, [started, text, speed]);

  return (
    <span className={className} style={{ fontFamily: "var(--font-mono)" }}>
      {display || text.replace(/./g, " ")}
    </span>
  );
}
