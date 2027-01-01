"use client";
import Link from "next/link";
import { ArmchairIcon as Armchair } from "@phosphor-icons/react/dist/csr/Armchair";
import { CaretDownIcon as CaretDown } from "@phosphor-icons/react/dist/csr/CaretDown";
import { CaretLeftIcon as CaretLeft } from "@phosphor-icons/react/dist/csr/CaretLeft";
import { CaretRightIcon as CaretRight } from "@phosphor-icons/react/dist/csr/CaretRight";
import { CaretUpIcon as CaretUp } from "@phosphor-icons/react/dist/csr/CaretUp";
import { PauseIcon as Pause } from "@phosphor-icons/react/dist/csr/Pause";
import { PencilSimpleLineIcon as PencilSimpleLine } from "@phosphor-icons/react/dist/csr/PencilSimpleLine";
import { PlayIcon as Play } from "@phosphor-icons/react/dist/csr/Play";
import { ChatCircleIcon as ChatCircle } from "@phosphor-icons/react/dist/csr/ChatCircle";
import { CheckCircleIcon as CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { CompassIcon as Compass } from "@phosphor-icons/react/dist/csr/Compass";
import { ExportIcon as Export } from "@phosphor-icons/react/dist/csr/Export";
import { GiftIcon as Gift } from "@phosphor-icons/react/dist/csr/Gift";
import { HandbagIcon as Handbag } from "@phosphor-icons/react/dist/csr/Handbag";
import { HeartIcon as Heart } from "@phosphor-icons/react/dist/csr/Heart";
import { MagnifyingGlassIcon as MagnifyingGlass } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";
import { MinusIcon as Minus } from "@phosphor-icons/react/dist/csr/Minus";
import { PlusIcon as Plus } from "@phosphor-icons/react/dist/csr/Plus";
import { EnvelopeSimpleIcon as Envelope } from "@phosphor-icons/react/dist/csr/EnvelopeSimple";
import { InstagramLogoIcon as Instagram } from "@phosphor-icons/react/dist/csr/InstagramLogo";
import { SketchLogoIcon as SketchLogo } from "@phosphor-icons/react/dist/csr/SketchLogo";
import { SignOutIcon as SignOut } from "@phosphor-icons/react/dist/csr/SignOut";
import { SlidersHorizontalIcon as SlidersHorizontal } from "@phosphor-icons/react/dist/csr/SlidersHorizontal";
import { TShirtIcon as TShirt } from "@phosphor-icons/react/dist/csr/TShirt";
import { ImageIcon as Picture } from "@phosphor-icons/react/dist/csr/Image";
import { PackageIcon as Package } from "@phosphor-icons/react/dist/csr/Package";
import { ReceiptIcon as Receipt } from "@phosphor-icons/react/dist/csr/Receipt";
import { ShieldCheckIcon as ShieldCheck } from "@phosphor-icons/react/dist/csr/ShieldCheck";
import { StorefrontIcon as Storefront } from "@phosphor-icons/react/dist/csr/Storefront";
import { UsersIcon as Users } from "@phosphor-icons/react/dist/csr/Users";
import { ChartBarIcon as ChartBar } from "@phosphor-icons/react/dist/csr/ChartBar";
import { UserIcon as User } from "@phosphor-icons/react/dist/csr/User";
import { UserCircleIcon as UserCircle } from "@phosphor-icons/react/dist/csr/UserCircle";
import { UserRectangleIcon as UserRectangle } from "@phosphor-icons/react/dist/csr/UserRectangle";
import { ClockCounterClockwiseIcon as Clock } from "@phosphor-icons/react/dist/csr/ClockCounterClockwise";
import { WarningCircleIcon as WarningCircle } from "@phosphor-icons/react/dist/csr/WarningCircle";
import { XIcon as X } from "@phosphor-icons/react/dist/csr/X";
import type { ReactNode } from "react";
import { img, imgSize, priceLead, rupees, type ShelfId, type Choice, type Piece, type Store } from "@/lib/data";
import { useCatalogue } from "./catalogue";
import { useShop } from "./shop";

// The app's one icon set: Phosphor, regular weight, filled when something is on. Imported one by one to keep the bundle small.
const icons = {
  search: MagnifyingGlass, recent: Clock, heart: Heart, bag: Handbag, chat: ChatCircle, plus: Plus, minus: Minus, share: Export, down: CaretDown, up: CaretUp, left: CaretLeft, right: CaretRight, pause: Pause, play: Play, close: X, gift: Gift, ok: CheckCircle, error: WarningCircle,
  photo: Picture, orders: Package, quote: Receipt, admin: ShieldCheck, store: Storefront, people: Users, overview: ChartBar,
  mail: Envelope, instagram: Instagram, explore: Compass, profile: UserCircle, account: User, preferences: SlidersHorizontal, logout: SignOut,
  wear: TShirt, home: Armchair, portraits: UserRectangle, jewellery: SketchLogo, personalised: PencilSimpleLine,
};
export type IconName = keyof typeof icons;
export const Icon = ({ name, fill, className = "" }: { name: IconName; fill?: boolean; className?: string }) => {
  const Glyph = icons[name];
  return <Glyph className={`icon ${className}`} weight={fill ? "fill" : "regular"} aria-hidden="true" />;
};

// Two-tone version in a logo colour, for the categories, and a gift for occasions. "All" is the logo mark itself.
export const CraftIcon = ({ name }: { name: "all" | "gift" | ShelfId }) => {
  if (name === "all") return <Mark className="craft" />;
  const Glyph = icons[name];
  return <Glyph className={`craft craft-${name}`} weight="duotone" aria-hidden="true" />;
};

export const Mark = ({ className = "mark" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 206 206" aria-hidden="true">
    <path d="M94 0A100 103 0 0 0 94 206Q100 206 100 200V6Q100 0 94 0Z" fill="var(--logo-gold)" />
    <path d="M112 0H200Q206 0 206 6V41A50 50 0 0 1 106 41V6Q106 0 112 0Z" fill="var(--logo-red)" />
    <path d="M112 106H198Q206 106 206 114V200Q206 206 200 206A94 94 0 0 1 106 112Q106 106 112 106Z" fill="var(--logo-green)" />
  </svg>
);

export const initials = (store: { maker: string }) => {
  const names = store.maker.trim().split(/\s+/);
  return (names[0][0] + (names.length > 1 ? names.at(-1)![0] : "")).toUpperCase();
};
// A maker's photo, or their initials until there is one
export function MakerPhoto({ store, className = "" }: { store: Pick<Store, "slug" | "maker" | "photo">; className?: string }) {
  const { tone } = useCatalogue();
  if (store.photo) return <img className={`maker-photo ${className}`} src={img(store.photo)} alt="" />;
  return <span className={`maker-photo ${className}`} data-tone={tone(store.slug)} aria-hidden="true">{initials(store)}</span>;
}

export function SaveButton({ piece, label }: { piece: Piece; label?: boolean }) {
  const { saved, toggleSaved } = useShop();
  const on = saved.includes(piece.slug);
  return (
    <button type="button" className={label ? "btn line" : "round save"} aria-pressed={on} aria-label={on ? `Remove ${piece.name} from wishlist` : `Add ${piece.name} to wishlist`} onClick={() => toggleSaved(piece.slug)}>
      <Icon name="heart" fill={on} />{label && (on ? "In wishlist" : "Add to wishlist")}
    </button>
  );
}

// note replaces the store link, action sits beside the price, children open below it
export function PieceCard({ piece, note, action, children }: { piece: Piece; note?: string; action?: ReactNode; children?: ReactNode }) {
  const store = useCatalogue().getStore(piece.store)!;
  return (
    <article className="card">
      <Link href={`/pieces/${piece.slug}`} className="card-link">
        <span className="shot"><img src={img(piece.image)} {...imgSize(piece)} alt={piece.alt} loading="lazy" /></span>
        <span className="card-name">{piece.name}</span>
      </Link>
      {note ? <span className="card-note">{note}</span> : <Link href={`/stores/${store.slug}`} className="card-store">{store.name}</Link>}
      <span className="card-meta"><span><b>{priceLead(piece)}{rupees(piece.price)}</b> <span>Made in {piece.days} days</span></span>{action}</span>
      {children}
      <SaveButton piece={piece} />
    </article>
  );
}

export function OptionPicker({ piece, choice, onChange, id }: { piece: Piece; choice: Choice; onChange: (c: Choice) => void; id: string }) {
  return (
    <>
      {piece.options.map((o) => (
        <fieldset className="opts" key={o.name}>
          <legend>{o.name}: <span>{choice[o.name] ?? "choose one"}</span></legend>
          <div className="opt-row">
            {o.choices.map((c) => (
              <label key={c.name} className={c.swatch ? "swatch" : "chip"} title={c.name}>
                <input type="radio" name={`${id}-${o.name}`} checked={choice[o.name] === c.name} onChange={() => onChange({ ...choice, [o.name]: c.name })} aria-label={c.swatch ? c.name : undefined} />
                {c.swatch ? <i style={{ background: c.swatch }} /> : <span>{c.name}{c.add ? <small> +{rupees(c.add)}</small> : null}</span>}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </>
  );
}

export function Stepper({ qty, onChange, name }: { qty: number; onChange: (n: number) => void; name: string }) {
  return (
    <span className="stepper">
      <button type="button" aria-label={`One fewer ${name}`} onClick={() => onChange(qty - 1)}><Icon name="minus" /></button>
      <span aria-live="polite">{qty}</span>
      <button type="button" aria-label={`One more ${name}`} onClick={() => onChange(qty + 1)}><Icon name="plus" /></button>
    </span>
  );
}

export function BagSummary({ store }: { store?: string }) {
  const { bag, total, count } = useShop();
  return (
    <div className="panel">
      {count === 0 ? <p className="muted">Your bag is empty. Add a piece{store ? ` from ${store}` : ""} to start an order.</p> : (
        <p className="sum"><span>{count} {count === 1 ? "piece" : "pieces"} in your bag</span><b>{rupees(total)}</b></p>
      )}
      {bag.length > 0 && <Link href="/bag" className="btn solid gold wide">Go to bag</Link>}
    </div>
  );
}
