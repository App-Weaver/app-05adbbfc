"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PRIMARY = [
  { href: "/learn", label: "Learning path" },
  { href: "/dashboard", label: "Daily review" },
  { href: "/progress", label: "Progress" },
];

const TOOLKIT = [
  { href: "/concepts", label: "Rosetta" },
  { href: "/cloud", label: "Cloud Dictionary" },
  { href: "/contexts", label: "Contexts" },
  { href: "/glossary", label: "Glossary" },
  { href: "/checklists", label: "Checklists" },
];

export default function NavLinks() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  return (
    <nav className="flex flex-wrap items-center gap-1">
      {PRIMARY.map((l, i) => (
        <Link
          key={l.href}
          href={l.href}
          className={`rounded-md px-2.5 py-1.5 text-sm font-semibold ${
            isActive(l.href)
              ? "bg-indigo-600 text-white"
              : i === 0
                ? "text-indigo-700 hover:bg-indigo-50"
                : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          {l.label}
        </Link>
      ))}
      <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:inline-block" aria-hidden />
      <span className="hidden text-xs font-semibold uppercase tracking-wide text-slate-400 lg:inline">Toolkit</span>
      {TOOLKIT.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`rounded-md px-2 py-1.5 text-xs font-medium ${
            isActive(l.href) ? "bg-indigo-50 text-indigo-700" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
