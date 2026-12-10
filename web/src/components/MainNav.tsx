"use client";
// A Client Component (runs in the browser too) because it needs the current URL
// to mark the active link.
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Table" },
  { href: "/results", label: "Results" },
];

export function MainNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      <ul className="flex gap-1">
        {links.map((l) => {
          const active = pathname === l.href;
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-sm px-3 py-1.5 text-white ${
                  active ? "bg-white/15 font-medium" : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
