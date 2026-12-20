"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Sends one anonymous page view per page. Skipped when the browser asks not to be tracked. */
export function VisitBeacon() {
  const path = usePathname();
  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.globalPrivacyControl || nav.doNotTrack === "1") return;
    fetch("/api/visit", { method: "POST", keepalive: true }).catch(() => {});
  }, [path]);
  return null;
}
