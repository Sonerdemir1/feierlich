"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./site.module.css";

// Menue-Knopf fuers Handy: haelt die Kopfzeile einzeilig.
export function MobileMenu({ label, links }: { label: string; links: { href: string; label: string; primary?: boolean }[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={box} className={styles.menu}>
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
        </svg>
      </button>
      {open && (
        <div className={styles.panel}>
          {links.map((link) => (
            <Link key={link.href} href={link.href} data-primary={link.primary || undefined} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
