"use client";

import { CaretDown, Coins, FilmReel, List, SignOut, SquaresFour, X } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ButtonLink, Popover } from "../ui";

interface Me {
  email: string;
  name: string | null;
  credits: number;
}

const LINKS = [
  { href: "/work", label: "Work" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/credits", label: "Credits" },
  { href: "/results", label: "Results" },
];

export function HeaderNav({ services }: { services: Array<{ slug: string; name: string }> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<Me | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/me", { cache: "no-store" })
        .then((r) => r.json())
        .then((j) => alive && setMe(j.user ?? null))
        .catch(() => alive && setMe((prev) => prev ?? null));
    void load();
    // The order chat and the game announce a balance change so this pill never lags behind the page.
    window.addEventListener("ff:credits", load);
    return () => {
      alive = false;
      window.removeEventListener("ff:credits", load);
    };
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const cur = (href: string) => (path === href || path.startsWith(href + "/") ? "page" : undefined);

  return (
    <>
      <nav className="nav-desktop" aria-label="Main">
        <Popover label="Services" trigger={<>Services <CaretDown weight="bold" size={12} /></>} align="left" triggerClassName="nav-link nav-pop">
          {(close) => (
            <div style={{ minWidth: 300 }}>
              {services.map((s) => (
                <Link key={s.slug} href={`/services/${s.slug}`} onClick={close} role="menuitem">
                  {s.name}
                </Link>
              ))}
              <Link href="/niches" onClick={close} role="menuitem" style={{ fontWeight: 600 }}>
                Browse by niche
              </Link>
            </div>
          )}
        </Popover>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="nav-link" aria-current={cur(l.href)}>
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="nav-right">
        {me === undefined ? (
          <span className="skeleton" style={{ width: 84, height: 38 }} aria-hidden />
        ) : me ? (
          <Popover
            label="Account menu"
            triggerClassName="btn btn-line btn-sm acct"
            trigger={
              <>
                <Coins weight="fill" size={16} className="acct-icon" />
                <span className="num">{me.credits}</span>
                <span className="acct-mail">{me.email}</span>
              </>
            }
          >
            {(close) => (
              <>
                <Link href="/dashboard" onClick={close} role="menuitem">
                  <SquaresFour weight="fill" size={18} /> Dashboard
                </Link>
                <Link href="/order" onClick={close} role="menuitem">
                  <FilmReel weight="fill" size={18} /> Order a video
                </Link>
                <Link href="/pricing" onClick={close} role="menuitem">
                  <Coins weight="fill" size={18} /> Add credits
                </Link>
                <hr className="divider" style={{ margin: "6px 0" }} />
                <form action="/api/auth/logout" method="post">
                  <button type="submit" role="menuitem">
                    <SignOut weight="fill" size={18} /> Sign out
                  </button>
                </form>
              </>
            )}
          </Popover>
        ) : (
          <Link href="/login" className="nav-link nav-signin">
            Sign in
          </Link>
        )}
        <ButtonLink href={me ? "/order" : "/login?next=/order"} magnetic small className="nav-cta">
          Start a video
        </ButtonLink>
        <button type="button" className="menu-btn" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
          {open ? <X weight="bold" size={22} /> : <List weight="bold" size={22} />}
        </button>
      </div>

      <div id="mobile-menu" className="mobile-menu" data-open={open} hidden={!open}>
        <nav aria-label="Mobile">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={cur(l.href)}>
              {l.label}
            </Link>
          ))}
          <Link href="/niches">Niches</Link>
          <Link href="/partners/kukulabs">Partners</Link>
          <Link href="/refund">Refunds</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <div className="mobile-actions">
          <ButtonLink href={me ? "/order" : "/login?next=/order"} block>
            Start a video
          </ButtonLink>
          {me ? (
            <ButtonLink href="/dashboard" variant="line" block>
              Dashboard
            </ButtonLink>
          ) : (
            <ButtonLink href="/login" variant="line" block>
              Sign in
            </ButtonLink>
          )}
        </div>
      </div>
    </>
  );
}
