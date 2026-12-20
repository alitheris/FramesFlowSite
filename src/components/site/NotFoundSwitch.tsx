"use client";

import { useEffect, useState, type ReactNode } from "react";

function adminHostName(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_ADMIN_URL || "").host.toLowerCase();
  } catch {
    return "";
  }
}

/**
 * The 404 page is built once and served to every visitor, so it cannot read the request host on the server
 * (doing so would make every page in the app render on demand). The public version is what the server sends;
 * on the admin host the plain admin version replaces it right after load.
 */
export function NotFoundSwitch({ admin, children }: { admin: ReactNode; children: ReactNode }) {
  const [onAdmin, setOnAdmin] = useState(false);
  useEffect(() => {
    const host = window.location.host.toLowerCase();
    setOnAdmin(host.startsWith("admin.") || (!!adminHostName() && host === adminHostName()));
  }, []);
  return <>{onAdmin ? admin : children}</>;
}
