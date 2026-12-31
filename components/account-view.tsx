"use client";
import { useEffect, useRef, type FormEvent } from "react";
import { useShop } from "./shop";

export function AccountView() {
  const { profile, setProfile, setToast, ready } = useShop();
  const form = useRef<HTMLFormElement>(null);
  // Logging out while this page is open empties the fields too
  useEffect(() => { if (!profile) form.current?.reset(); }, [profile]);
  if (!ready) return <main className="wrap page" aria-busy="true" />;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    setProfile({ name: read("name"), email: read("email"), tel: read("tel"), address: read("address"), pin: read("pin") });
    setToast("Your details are saved");
  };
  return (
    <main className="wrap page narrow">
      <h1 className="big">Account</h1>
      <p className="lead">Giftd has no sign-in yet, so this is a demo profile. Your details stay in this browser and are not sent anywhere.</p>
      <form ref={form} onSubmit={submit} className="form panel">
        <label>Full name<input name="name" required autoComplete="name" pattern=".*\S.*" defaultValue={profile?.name} /></label>
        <label>Email<input name="email" type="email" autoComplete="email" defaultValue={profile?.email} /></label>
        <label>Mobile number<input name="tel" type="tel" autoComplete="tel" inputMode="tel" defaultValue={profile?.tel} /></label>
        <label>Delivery address<textarea name="address" rows={3} autoComplete="street-address" defaultValue={profile?.address} /></label>
        <label>PIN code<input name="pin" inputMode="numeric" pattern="[1-9][0-9]{5}" title="Six digit PIN code" autoComplete="postal-code" defaultValue={profile?.pin} /></label>
        <button className="btn solid go">Save details</button>
      </form>
    </main>
  );
}
