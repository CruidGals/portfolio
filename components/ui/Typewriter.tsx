"use client";

import { useEffect, useRef } from "react";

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
  const textRef = useRef<HTMLSpanElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    let i = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const write = (value: string, showCursor: boolean) => {
      if (textRef.current) textRef.current.textContent = value;
      if (cursorRef.current) cursorRef.current.hidden = !showCursor;
    };

    const finish = () => {
      if (cancelled) return;
      write(text, false);
      onDoneRef.current?.();
    };

    write("", cursor && !reduced && text.length > 0);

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
      write(text.slice(0, i), cursor && i < text.length);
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
  }, [cursor, text, speed]);

  return (
    <span className={className}>
      <span ref={textRef} />
      {cursor ? (
        <span ref={cursorRef} className="blink text-[var(--accent)]">
          █
        </span>
      ) : null}
    </span>
  );
}
