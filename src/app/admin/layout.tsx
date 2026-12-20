import "../admin.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "FramesFlow admin", template: "%s | FramesFlow admin" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
