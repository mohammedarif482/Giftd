"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { signInPath, useAuth } from "./auth";
import { useShop } from "./shop";
import { Icon } from "./ui";

export function ProfileMenu({ path }: { path: string }) {
  const { saved, setToast } = useShop();
  const { user, profile, store, admin, unread, signOut } = useAuth();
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
    ask.current!.showModal();
  };
  const here = (to: string) => (path === to ? "page" : undefined);
  const close = () => setOpen(false);
  const on = ["/wishlist", "/orders", "/gift-cards", "/account", "/preferences", "/contact"].includes(path);

  return (
    <>
      <div className="profile" ref={box} onKeyDown={onKeyDown}>
        <button type="button" ref={button} aria-label="Profile" aria-expanded={open} aria-controls="profile-menu" data-on={on} onClick={() => setOpen(!open)}>
          {user ? <i className="avatar" aria-hidden="true">{([...(profile?.name ?? "")][0] ?? "G").toUpperCase()}</i> : <Icon name="profile" fill={on} />}<span>Profile</span><Icon name="down" className="caret" />
        </button>
        {open && (
          <div className="menu" id="profile-menu">
            {profile && <p><b>{profile.name || "Your account"}</b><small>{profile.email || profile.phone}</small></p>}
            {user && <Link href="/orders" aria-current={here("/orders")} onClick={close}><Icon name="orders" />Orders</Link>}
            <Link href="/wishlist" aria-current={here("/wishlist")} onClick={close}><Icon name="heart" />Wishlist{saved.length > 0 && <small>{saved.length}</small>}</Link>
            <Link href="/gift-cards" aria-current={here("/gift-cards")} onClick={close}><Icon name="gift" />Gift cards</Link>
            <Link href="/account" aria-current={here("/account")} onClick={close}><Icon name="account" />Account</Link>
            <Link href="/preferences" aria-current={here("/preferences")} onClick={close}><Icon name="preferences" />Preferences</Link>
            <Link href="/partner" onClick={close}><Icon name="store" />{store ? "Partner portal" : "Sell on Giftd"}{unread.selling > 0 && <small>{unread.selling}</small>}</Link>
            {admin && <Link href="/admin" onClick={close}><Icon name="admin" />Admin portal</Link>}
            <Link href="/contact" aria-current={here("/contact")} onClick={close}><Icon name="mail" />Contact us</Link>
            {user ? <button type="button" onClick={logout}><Icon name="logout" />Log out</button> : <Link href={signInPath(path)} onClick={close}><Icon name="profile" />Sign in</Link>}
          </div>
        )}
      </div>
      <dialog ref={ask} className="ask" aria-labelledby="ask-title" onClick={(e) => { if (e.target === ask.current) ask.current!.close(); }}>
        <div>
          <h2 id="ask-title">Log out?</h2>
          <p>Your bag and wishlist stay in this browser.</p>
          <div className="btns"><button type="button" className="btn line grow" onClick={() => ask.current!.close()}>Cancel</button><button type="button" className="btn solid go grow" onClick={() => { ask.current!.close(); void signOut().then(() => setToast("You’re logged out")); }}>Log out</button></div>
        </div>
      </dialog>
    </>
  );
}
