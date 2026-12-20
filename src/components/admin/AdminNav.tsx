"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { List, X } from "@phosphor-icons/react";
import { LogoMark } from "@/components/site/Logo";

export interface NavItem {
  href: string;
  label: string;
  count?: number;
  alert?: boolean;
}

/** Sidebar on wide screens, a drop-down menu on phones. Links are host-relative because the admin host rewrites them to /admin. */
export function AdminNav({ items, email }: { items: NavItem[]; email: string }) {
  const raw = usePathname() || "/";
  const path = raw.replace(/^\/admin(?=\/|$)/, "") || "/";
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

  return (
    <aside className="adm-side" data-open={open}>
      <div className="adm-brand">
        <Link href="/" onClick={() => setOpen(false)}>
          <LogoMark size={32} />
          <span>FramesFlow admin</span>
        </Link>
        <button type="button" className="adm-burger" aria-expanded={open} aria-controls="adm-links" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
          {open ? <X size={22} weight="bold" /> : <List size={22} weight="bold" />}
        </button>
      </div>
      <nav id="adm-links" className="adm-links" aria-label="Admin">
        {items.map((it) => (
          <Link key={it.href} href={it.href} aria-current={active(it.href) ? "page" : undefined} onClick={() => setOpen(false)}>
            <span>{it.label}</span>
            {it.count ? <b className={`adm-badge${it.alert ? " alert" : ""}`}>{it.count}</b> : null}
          </Link>
        ))}
      </nav>
      <div className="adm-who">
        <span title={email}>{email}</span>
        <form action="/api/auth/logout" method="post">
          <button type="submit">Sign out</button>
        </form>
      </div>
    </aside>
  );
}
