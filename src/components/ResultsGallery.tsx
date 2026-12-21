"use client";

/**
 * YouTube Studio screenshots with their figures written out as text next to them. Press a screenshot to
 * see it at full size. On the home page the cards sit two across; on the Results page the wide ones get a full row.
 */
import { MagnifyingGlassPlus, X } from "@phosphor-icons/react";
import { useState } from "react";
import { Modal } from "./ui";
import type { ResultItem } from "@/content/results";

export function ResultsGallery({ items, variant = "compact" }: { items: ResultItem[]; variant?: "compact" | "page" }) {
  const [open, setOpen] = useState<ResultItem | null>(null);
  return (
    <>
      <ul className="results" data-variant={variant}>
        {items.map((r) => (
          <li key={r.id} className="result" data-wide={r.width / r.height > 2}>
            <button type="button" className="result-shot" onClick={() => setOpen(r)} aria-label={`Enlarge screenshot: ${r.headline}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.image} width={r.width} height={r.height} alt={r.alt} loading="lazy" decoding="async" draggable={false} />
              <span className="result-zoom" aria-hidden>
                <MagnifyingGlassPlus weight="bold" size={15} />
                Enlarge
              </span>
            </button>
            <div className="result-body">
              <span className="hint">
                {r.kind}, {r.period.toLowerCase()}
              </span>
              <b>{r.headline}</b>
              <p>{r.detail}</p>
            </div>
          </li>
        ))}
      </ul>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `Screenshot: ${open.headline}` : "Screenshot"} maxWidth={1320}>
        {open ? (
          <div className="result-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={open.image} width={open.width} height={open.height} alt={open.alt} decoding="async" />
            <button type="button" className="result-close" onClick={() => setOpen(null)} aria-label="Close screenshot">
              <X weight="bold" size={18} />
            </button>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
