"use client";

import { ReactNode, useEffect, useState } from "react";

// The top bar of a terminal window: three dots and a title
export function WindowBar({
  title,
  right,
}: {
  title: string;
  right?: ReactNode;
}) {
  return (
    <div className="term-bar">
      <span className="flex gap-1.5">
        <span className="dot bg-[#ff5f56]" />
        <span className="dot bg-[#ffbd2e]" />
        <span className="dot bg-[#27c93f]" />
      </span>
      <span className="ml-2 truncate">{title}</span>
      <span className="ml-auto">{right}</span>
    </div>
  );
}

// Types a line once, with a blinking cursor. Give it a key so it restarts when the text changes.
export function TypedText({
  text,
  speed = 35,
}: {
  text: string;
  speed?: number;
}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let typed = 0;
    const timer = setInterval(() => {
      typed += 1;
      setCount(typed);
      if (typed >= text.length) clearInterval(timer);
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);

  return (
    <>
      <span>{text.slice(0, count)}</span>
      <span className="t-cursor" />
    </>
  );
}

// Types a line, waits, deletes it, then types the next one
export function TerminalTyper({ lines }: { lines: string[] }) {
  const [line, setLine] = useState(0);
  const [count, setCount] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const text = lines[line];
    let delay = deleting ? 18 : 38;
    if (!deleting && count === text.length) delay = 2200;
    if (deleting && count === 0) delay = 350;

    const timer = setTimeout(() => {
      if (!deleting && count < text.length) {
        setCount(count + 1);
      } else if (!deleting) {
        setDeleting(true);
      } else if (count > 0) {
        setCount(count - 1);
      } else {
        setDeleting(false);
        setLine((line + 1) % lines.length);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [line, count, deleting, lines]);

  return (
    <>
      <span>{lines[line].slice(0, count)}</span>
      <span className="t-cursor" />
    </>
  );
}