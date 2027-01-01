"use client";
import { useState, type FormEvent } from "react";
import { img, rupees } from "@/lib/data";
import { email } from "@/lib/contact";
import { useShop } from "./shop";
import { Icon, Mark } from "./ui";

const amounts = [500, 1000, 2000, 5000];
const designs = [{ name: "Red", tone: 2, image: "couple" }, { name: "Green", tone: 1, image: "planter-rose" }, { name: "Mustard", tone: 0, image: "pendants" }];

/** Design a gift card and ask for it by email. Nothing is sold or stored here: the site takes no payments yet, and the bag can't spend a card. */
export function GiftCardsView() {
  const { setToast } = useShop();
  const [amount, setAmount] = useState(1000);
  const [design, setDesign] = useState(designs[0]);
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [note, setNote] = useState("");
  const details = [`Amount: ${rupees(amount)}`, `Colour: ${design.name}`, `To: ${to.trim()}`, `From: ${from.trim()}`, `Message: ${note.trim() || "None"}`].join("\n");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    location.href = `mailto:${email}?subject=${encodeURIComponent(`Gift card for ${to.trim()}`)}&body=${encodeURIComponent(`Hello Giftd,\n\nI’d like a gift card.\n\n${details}`)}`;
  };
  const copy = () => navigator.clipboard.writeText(details).then(() => setToast("Details copied"), () => setToast("Couldn’t copy the details"));
  return (
    <main className="wrap page">
      <h1 className="big">Gift cards</h1>
      <p className="lead">For when you know they’d love something handmade, but not which piece.</p>
      <div className="gift">
        <div className="gift-card" data-tone={design.tone} role="img" aria-label={`Your card: ${rupees(amount)}, in ${design.name.toLowerCase()}`}>
          <div><i><Mark /></i><b>{rupees(amount)}</b><p>{note.trim() || "Pick something you love."}</p><small>To {to.trim() || "someone special"}<br />From {from.trim() || "you"}</small></div>
          <img src={img(design.image)} alt="" />
        </div>
        <form className="form" onSubmit={submit}>
          <fieldset className="opts"><legend>Amount</legend><div className="opt-row">{amounts.map((a) => <label key={a} className="chip"><input type="radio" name="amount" checked={a === amount} onChange={() => setAmount(a)} /><span>{rupees(a)}</span></label>)}</div></fieldset>
          <fieldset className="opts"><legend>Colour: <span>{design.name}</span></legend><div className="opt-row">{designs.map((d) => <label key={d.name} className="swatch" data-tone={d.tone} title={d.name}><input type="radio" name="colour" aria-label={d.name} checked={d === design} onChange={() => setDesign(d)} /><i style={{ background: "var(--tone)" }} /></label>)}</div></fieldset>
          <label>To<input required maxLength={40} pattern=".*\S.*" title="Who the card is for" value={to} onChange={(e) => setTo(e.target.value)} /></label>
          <label>From<input required maxLength={40} pattern=".*\S.*" title="Your name" autoComplete="name" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label>Message (optional)<textarea rows={3} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <button className="btn solid wide"><Icon name="mail" />Ask for this card</button>
          <p className="muted">This opens an email to us with your card’s details. Nothing is charged here: we’ll write back to arrange the rest. No email app? <button type="button" onClick={copy}>Copy the details</button> and send them to {email}.</p>
        </form>
      </div>
    </main>
  );
}
