import type { ReactNode } from "react";
import { usd } from "@/lib/plans";

export function Head({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <header className="adm-head">
      <div>
        <h1>{title}</h1>
        {sub ? <p className="adm-sub">{sub}</p> : null}
      </div>
      {children}
    </header>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="adm-empty">{children}</p>;
}

export const money = (cents: number) => usd(cents / 100, 2);

export function Card({ title, children, id }: { title?: string; children: ReactNode; id?: string }) {
  return (
    <section className="adm-card" id={id} aria-label={title}>
      {title ? <h2>{title}</h2> : null}
      {children}
    </section>
  );
}

/** Short mix label for tables, for example "C60 S20 2D10 3D10". */
export function mixLabel(o: { mix_clips: number; mix_stock: number; mix_2d: number; mix_3d: number }): string {
  return [o.mix_clips && `C${o.mix_clips}`, o.mix_stock && `S${o.mix_stock}`, o.mix_2d && `2D${o.mix_2d}`, o.mix_3d && `3D${o.mix_3d}`].filter(Boolean).join(" ");
}
