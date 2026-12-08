"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldIcon } from "./Shield3D";
import { useUser } from "./useUser";

export default function Nav() {
  const { user, refresh } = useUser();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/", label: "Home" },
    { href: "/scan", label: "Scan" },
    ...(user ? [{ href: "/dashboard", label: "My Dashboard" }] : []),
    ...(user?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    await refresh();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-[#05070f]/70 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
          <ShieldIcon size={30} />
          <span>
            VirusGuard <span className="text-gradient">2026</span>
          </span>
        </Link>

        <button
          className="rounded-lg p-2 md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d={open ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} />
          </svg>
        </button>

        <div
          className={`${open ? "flex" : "hidden"} absolute left-0 right-0 top-full flex-col gap-1 border-b border-white/5 bg-[#05070f]/95 p-4 md:static md:flex md:flex-row md:items-center md:gap-1 md:border-0 md:bg-transparent md:p-0`}
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`rounded-full px-4 py-2 text-sm transition ${
                pathname === l.href ? "bg-white/10 text-cyan" : "text-white/75 hover:text-white"
              }`}
            >
              {l.label}
            </Link>
          ))}
          {user ? (
            <button onClick={logout} className="btn-ghost ml-0 !py-2 text-sm md:ml-2">
              Sign out
            </button>
          ) : (
            <Link href="/login" onClick={() => setOpen(false)} className="btn-3d ml-0 !py-2 text-sm md:ml-2">
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
