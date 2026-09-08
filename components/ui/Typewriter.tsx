"use client";

import { useEffect, useRef, useState } from "react";

type TypewriterProps = {
  text: string;
  speed?: number;
  className?: string;
  cursor?: boolean;
  onDone?: () => void;
};

export function Typewriter({
  text,
  speed = 12,
  className,
  cursor = false,
  onDone,
}: TypewriterProps) {
  const [index, setIndex] = useState(0);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    let i = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const finish = () => {
      if (cancelled) return;
      setIndex(text.length);
      onDoneRef.current?.();
    };

    if (reduced || text.length === 0) {
      timer = window.setTimeout(finish, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    const tick = () => {
      i += 1;
      if (cancelled) return;
      setIndex(i);
      if (i >= text.length) {
        onDoneRef.current?.();
        return;
      }
      timer = window.setTimeout(tick, speed);
    };

    timer = window.setTimeout(tick, speed);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [text, speed]);

  return (
    <span className={className}>
      {text.slice(0, index)}
      {cursor && index < text.length ? (
        <span className="blink text-[var(--accent)]">█</span>
      ) : null}
    </span>
  );
}
