"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useShop } from "./shop";
import { Icon } from "./ui";

export function ProfileMenu({ path }: { path: string }) {
  const { profile, saved, setProfile, setToast } = useShop();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const ask = useRef<HTMLDialogElement>(null);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current!.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); };
  }, [open]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") { setOpen(false); button.current!.focus(); }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...box.current!.querySelectorAll<HTMLElement>(".menu a, .menu button")];
    const at = items.indexOf(document.activeElement as HTMLElement);
    items[e.key === "ArrowDown" ? (at + 1) % items.length : at < 1 ? items.length - 1 : at - 1].focus();
  };
  const logout = () => {
    setOpen(false);
    button.current!.focus();
    if (profile) ask.current!.showModal(); else setToast("You’re not logged in. Add your details in Account.");
  };
  const here = (to: string) => (path === to ? "page" : undefined);
  const close = () => setOpen(false);
  const on = ["/saved", "/account", "/preferences"].includes(path);

  return (
    <>
      <div className="profile" ref={box} onKeyDown={onKeyDown}>
        <button type="button" ref={button} aria-label="Profile" aria-expanded={open} aria-controls="profile-menu" data-on={on} onClick={() => setOpen(!open)}>
          {profile ? <i className="avatar" aria-hidden="true">{[...profile.name][0].toUpperCase()}</i> : <Icon name="profile" fill={on} />}<span>Profile</span><Icon name="down" className="caret" />
        </button>
        {open && (
          <div className="menu" id="profile-menu">
            {profile && <p><b>{profile.name}</b>{profile.email && <small>{profile.email}</small>}</p>}
            <Link href="/saved" aria-current={here("/saved")} onClick={close}><Icon name="heart" />Saved{saved.length > 0 && <small>{saved.length}</small>}</Link>
            <Link href="/account" aria-current={here("/account")} onClick={close}><Icon name="account" />Account</Link>
            <Link href="/preferences" aria-current={here("/preferences")} onClick={close}><Icon name="preferences" />Preferences</Link>
            <button type="button" onClick={logout}><Icon name="logout" />Logout</button>
          </div>
        )}
      </div>
      <dialog ref={ask} className="ask" aria-labelledby="ask-title" onClick={(e) => { if (e.target === ask.current) ask.current!.close(); }}>
        <div>
          <h2 id="ask-title">Log out?</h2>
          <p>This clears your name and delivery details from this browser. Your bag and saved pieces stay.</p>
          <div className="btns"><button type="button" className="btn line grow" onClick={() => ask.current!.close()}>Cancel</button><button type="button" className="btn solid go grow" onClick={() => { ask.current!.close(); setProfile(null); setToast("You’re logged out"); }}>Log out</button></div>
        </div>
      </dialog>
    </>
  );
}
