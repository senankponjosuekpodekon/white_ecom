"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function MobileMenu({
  label,
  links,
}: {
  label: string;
  links: Array<{ label: string; href: string }>;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [previousPathname, setPreviousPathname] = useState(pathname);
  if (pathname !== previousPathname) {
    setPreviousPathname(pathname);
    setOpen(false);
  }

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="h-10 w-10 text-xl text-[var(--color-foreground)]"
      >
        {open ? "✕" : "☰"}
      </button>
      {open && (
        <nav className="absolute inset-x-0 top-16 flex flex-col gap-1 border-b border-[var(--color-border)] bg-[var(--color-surface)] p-4">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="py-2 text-sm font-medium text-[var(--color-foreground)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
