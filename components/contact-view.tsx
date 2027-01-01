"use client";
import Link from "next/link";
import { email, instagram } from "@/lib/contact";
import { Icon } from "./ui";

export const ContactView = () => (
  <main className="wrap page">
    <h1 className="big">Contact us</h1>
    <p className="lead">Stuck on something, or have an idea for us? Pick whichever is easiest.</p>
    <ul className="reach">
      <li data-tone="1"><Link href="/messages"><Icon name="chat" /><small>About a piece or an order</small><b>Message the maker</b><span>They make it and send it, so they can answer fastest.</span><Icon name="right" /></Link></li>
      <li data-tone="2"><a href={`mailto:${email}`}><Icon name="mail" /><small>Anything else</small><b>{email}</b><span>Your account, a problem with an order, or selling on Giftd.</span><Icon name="right" /></a></li>
      <li data-tone="0"><a href={instagram.href} target="_blank" rel="noopener noreferrer" aria-label={`Giftd on Instagram, ${instagram.name}, opens in a new tab`}><Icon name="instagram" /><small>Say hello</small><b>{instagram.name}</b><span>Find us on Instagram.</span><Icon name="right" /></a></li>
    </ul>
  </main>
);
