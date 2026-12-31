"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { getPiece, getStore, img, priceOf, rupees } from "@/lib/data";
import { useShop, type Order } from "./shop";
import { Icon, Stepper } from "./ui";

export function BagView() {
  const { bag, total, setQty, placeOrder, ready, profile, prefs } = useShop();
  const [checkout, setCheckout] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  if (!ready) return <main className="wrap page" aria-busy="true" />;
  if (order) return (
    <main className="wrap page"><div className="empty"><Icon name="ok" fill className="ok" /><h1 className="big">Thank you, {order.name}</h1><p>Order {order.id} for {rupees(order.total)} is saved. This is a demo, so nothing was charged and no maker was notified.</p><Link href="/" className="btn solid go">Keep browsing</Link></div></main>
  );
  if (!bag.length) return (
    <main className="wrap page"><div className="empty"><Icon name="bag" /><h1 className="big">Your bag is empty</h1><p>Pieces you add will wait here until you’re ready.</p><Link href="/" className="btn solid go">Browse the market</Link></div></main>
  );
  const longest = Math.max(...bag.map((l) => getPiece(l.slug)!.days));
  const stores = [...new Set(bag.map((l) => getPiece(l.slug)!.store))];
  const known = prefs.fill ? profile : null;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Connect the payment provider here, then create the order on the server.
    setOrder(placeOrder(String(new FormData(e.currentTarget).get("name")).trim().split(" ")[0]));
    scrollTo(0, 0);
  };
  return (
    <main className="wrap page">
      <h1 className="big">Your bag</h1>
      <div className="bag">
        <div>
          {stores.map((s) => (
            <section key={s} className="shelf-list"><h2><Link href={`/stores/${s}`}>{getStore(s)!.name}</Link></h2><ul>
              {bag.filter((l) => getPiece(l.slug)!.store === s).map((l) => {
                const p = getPiece(l.slug)!;
                return (
                  <li className="row" key={l.id}><div className="row-main">
                    <Link href={`/pieces/${p.slug}`} className="row-link"><img src={img(p.image)} alt={p.alt} /><span><b>{p.name}</b><small>{Object.values(l.choice).join(", ") || "As shown"}</small></span></Link>
                    <Stepper qty={l.qty} onChange={(n) => setQty(l.id, n)} name={p.name} />
                    <span className="row-price">{rupees(priceOf(p, l.choice) * l.qty)}</span>
                  </div></li>
                );
              })}
            </ul></section>
          ))}
        </div>
        <aside className="sticky"><div className="panel">
          <p className="sum"><span>Pieces</span><b>{rupees(total)}</b></p>
          <p className="muted">The slowest piece takes about {longest} days to make.</p>
          {!checkout ? <button type="button" className="btn solid wide" onClick={() => setCheckout(true)}>Check out</button> : (
            <form onSubmit={submit} className="form">
              <label>Full name<input name="name" required autoComplete="name" pattern=".*\S.*" defaultValue={known?.name} /></label>
              <label>Mobile number<input name="tel" type="tel" required autoComplete="tel" inputMode="tel" defaultValue={known?.tel} /></label>
              <label>Delivery address<textarea name="address" required rows={3} autoComplete="street-address" defaultValue={known?.address} /></label>
              <label>PIN code<input name="pin" required inputMode="numeric" pattern="[1-9][0-9]{5}" title="Six digit PIN code" autoComplete="postal-code" defaultValue={known?.pin} /></label>
              <button className="btn solid wide">Place demo order</button>
            </form>
          )}
        </div></aside>
      </div>
    </main>
  );
}
