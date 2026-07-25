import { type ReactNode, useEffect, useState } from "react";

export function Parallax({ children, speed = 0.5 }: { children: ReactNode; speed?: number }) {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setOffset(window.scrollY * speed);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [speed]);

  return (
    <div style={{ transform: `translateY(${offset}px)` }}>
      {children}
    </div>
  );
}
