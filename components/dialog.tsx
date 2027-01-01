"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";

/** A question or a short form over the page. Render it to open it, and stop rendering it in onClose. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { if (!box.current!.open) box.current!.showModal(); }, []);
  // The backdrop is part of the dialog element, so a press that starts on the element itself was outside the content
  return (
    <dialog ref={box} className="ask" aria-labelledby={id} onClose={onClose} onPointerDown={(e) => { if (e.target === box.current) box.current!.close(); }}>
      <div><h2 id={id}>{title}</h2>{children}</div>
    </dialog>
  );
}

/** Asks before doing something that can't be taken back */
export function Confirm({ title, text, yes, no = "Go back", busy, error, onYes, onClose }: { title: string; text: string; yes: string; no?: string; busy?: boolean; error?: string; onYes: () => void; onClose: () => void }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{text}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="btns"><button type="button" className="btn line grow" onClick={onClose}>{no}</button><button type="button" className="btn solid grow" disabled={busy} onClick={onYes}>{yes}</button></div>
    </Dialog>
  );
}
