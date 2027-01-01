"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { img, priceOf, rupees } from "@/lib/data";
import { call } from "@/lib/supabase";
import { signInPath, useAuth } from "./auth";
import { useCatalogue } from "./catalogue";
import { DeliveryFields, readDelivery } from "./delivery";
import { useAct, useShop } from "./shop";
import { Icon, Stepper } from "./ui";

export function BagView() {
  const { bag, total, setQty, clearBag, ready, prefs } = useShop();
  const { getPiece, getStore } = useCatalogue();
  const auth = useAuth();
  const router = useRouter();
  const { busy, error, act } = useAct();
  // Names this attempt, so sending it twice by accident still makes one set of orders
  const attempt = useRef("");
  const [checkout, setCheckout] = useState(false);
  const [order, setOrder] = useState<{ name: string; numbers: string[]; total: number } | null>(null);
  if (!ready || !auth.ready) return <main className="wrap page" aria-busy="true" />;
  if (order) return (
    <main className="wrap page"><div className="empty"><Icon name="ok" fill className="ok" /><h1 className="big">Thank you, {order.name}</h1><p>{order.numbers.length > 1 ? `Orders ${order.numbers.join(", ")} are` : `Order ${order.numbers[0]} is`} confirmed for {rupees(order.total)}. Nothing was charged: the maker will contact you to arrange payment and delivery.</p><Link href="/orders" className="btn solid go">See your orders</Link></div></main>
  );
  if (!bag.length) return (
    <main className="wrap page"><div className="empty"><Icon name="bag" /><h1 className="big">Your bag is empty</h1><p>Pieces you add will wait here until you’re ready.</p><Link href="/" className="btn solid go">Browse the market</Link></div></main>
  );
  const longest = Math.max(...bag.map((l) => getPiece(l.slug)!.days));
  const stores = [...new Set(bag.map((l) => getPiece(l.slug)!.store))];
  const known = prefs.fill ? auth.profile : null;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = readDelivery(e.currentTarget);
    attempt.current ||= crypto.randomUUID();
    // The database works out the prices again. It is told the total shown here only so it can refuse if that is out of date.
    // When payment is added, it goes between this and showing the order as confirmed.
    void act(async () => {
      const made = await call<{ number: string; total: number }[]>("place_orders", { p_checkout: attempt.current, p_lines: bag.map(({ slug, choice, qty }) => ({ slug, choice, qty })), p_expected: total, p_name: d.name, p_phone: d.phone, p_address: d.address, p_pin: d.pin });
      attempt.current = "";
      setOrder({ name: d.name.split(" ")[0], numbers: made.map((o) => o.number), total: made.reduce((n, o) => n + o.total, 0) });
      clearBag();
      scrollTo(0, 0);
    });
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
          {!checkout ? <button type="button" className="btn solid wide" onClick={() => (auth.user ? setCheckout(true) : router.push(signInPath("/bag")))}>{auth.user ? "Check out" : "Sign in to check out"}</button> : (
            <form onSubmit={submit} className="form">
              <DeliveryFields known={known} />
              {error && <p className="error" role="alert">{error}</p>}
              <button className="btn solid wide" disabled={busy}>Place order</button>
              <p className="muted">You don’t pay here. Each maker arranges payment with you.</p>
            </form>
          )}
        </div></aside>
      </div>
    </main>
  );
}
