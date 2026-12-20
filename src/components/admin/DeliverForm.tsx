"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { quoteCredits, STYLE_LABEL, type StyleKey } from "@/lib/plans";
import { Note, useAct } from "./Act";

const KEYS: StyleKey[] = ["clips", "stock", "anim2d", "anim3d"];

/** Delivery box: video link, final length and mix. The credit figure updates as the numbers change. */
export function DeliverForm({
  orderId,
  estMinutes,
  mix,
  chargedBefore,
  heldCredits,
  videoUrl,
  delivered,
}: {
  orderId: string;
  estMinutes: number;
  mix: Record<StyleKey, number>;
  chargedBefore: number | null;
  heldCredits: number;
  videoUrl: string | null;
  delivered: boolean;
}) {
  const { act, busy, note } = useAct();
  const [url, setUrl] = useState(videoUrl ?? "");
  const [minutes, setMinutes] = useState(String(estMinutes));
  const [m, setM] = useState<Record<StyleKey, string>>({ clips: String(mix.clips), stock: String(mix.stock), anim2d: String(mix.anim2d), anim3d: String(mix.anim3d) });
  const [noteText, setNoteText] = useState("");
  const [sendEmail, setSendEmail] = useState(true);

  const quote = useMemo(() => quoteCredits(Number(minutes) || 0, { clips: Number(m.clips), stock: Number(m.stock), anim2d: Number(m.anim2d), anim3d: Number(m.anim3d) }), [minutes, m]);
  const total = KEYS.reduce((a, k) => a + (Number(m[k]) || 0), 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await act({
      action: "order.deliver",
      id: orderId,
      videoUrl: url,
      finalMinutes: Number(minutes),
      mix: { clips: Number(m.clips), stock: Number(m.stock), anim2d: Number(m.anim2d), anim3d: Number(m.anim3d) },
      note: noteText,
      sendEmail,
    });
  }

  return (
    <form onSubmit={submit} className="adm-form" noValidate>
      <div className="field">
        <label className="label" htmlFor="d-url">
          Video link
        </label>
        <input id="d-url" className="input" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://drive.google.com/file/d/..." />
        <p className="hint">Google Drive, Dropbox, YouTube (unlisted) or a direct .mp4 link. Set sharing to anyone with the link.</p>
      </div>

      {chargedBefore === null ? (
        <>
          <div className="adm-grid-2">
            <div className="field">
              <label className="label" htmlFor="d-min">
                Finished length (minutes)
              </label>
              <input id="d-min" className="input num" type="number" min={0.5} max={240} step={0.1} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
            </div>
            <div className="adm-quote" aria-live="polite">
              <small>Credits to charge</small>
              <b className="num">{quote.charged}</b>
              <span className="num">{quote.raw} exact, rounded down. {heldCredits} held now.</span>
            </div>
          </div>
          <fieldset className="adm-mix">
            <legend className="label">Final mix (percent of the video)</legend>
            {KEYS.map((k) => (
              <div className="field" key={k}>
                <label htmlFor={`d-${k}`}>{STYLE_LABEL[k]}</label>
                <input id={`d-${k}`} className="input num" type="number" min={0} max={100} step={1} value={m[k]} onChange={(e) => setM({ ...m, [k]: e.target.value })} />
              </div>
            ))}
            <p className="hint">{total === 100 ? "Adds up to 100." : `Adds up to ${total}. It is scaled to 100 when saved.`}</p>
          </fieldset>
        </>
      ) : (
        <p className="hint">{chargedBefore} credits were already charged on the first delivery. Delivering again does not charge again.</p>
      )}

      <div className="field">
        <label className="label" htmlFor="d-note">
          Note for the customer (optional)
        </label>
        <textarea id="d-note" className="textarea" style={{ minHeight: 72 }} value={noteText} onChange={(e) => setNoteText(e.target.value)} maxLength={1000} />
      </div>
      <label className="adm-check">
        <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} /> Email the customer now
      </label>
      <div className="adm-form-foot">
        <Button type="submit" variant="lime" disabled={busy || !url.trim()}>
          {busy ? "Delivering" : delivered ? "Deliver again" : "Deliver video"}
        </Button>
      </div>
      <Note note={note} />
    </form>
  );
}
