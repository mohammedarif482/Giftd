// Rows as the database returns them. The rules behind them are in supabase/migrations.
import type { CategoryId, Choice, OptionGroup } from "./data";

export type Profile = { id: string; name: string; email: string; phone: string; address: string; pin: string; created_at: string };
export type StoreStatus = "pending" | "live" | "rejected" | "paused";
export type StoreRow = { id: string; slug: string; owner: string | null; name: string; maker: string; does: string; about: string; cover: string | null; cover_at: string | null; photo: string | null; status: StoreStatus; review_note: string; created_at: string };
export type PieceRow = { id: string; slug: string; store_id: string; name: string; category: CategoryId; section: string; price: number; days: number; image: string; image_w: number | null; image_h: number | null; alt: string; about: string; gift: boolean; personalised: boolean; options: OptionGroup[]; status: "live" | "hidden" };

export type HighlightRow = { id: string; store_id: string; name: string; created_at: string };
export type StoryRow = { id: string; store_id: string; highlight_id: string | null; piece_id: string | null; photo: string; title: string; body: string; created_at: string };
export type HomeHighlightRow = { id: string; name: string; cover: string | null; position: number };
export type HomeSlideRow = { id: string; highlight_id: string; tag: string; title: string; body: string; photo: string | null; piece_id: string | null; store_id: string | null; position: number };

export type RequestStatus = "requested" | "discussing" | "quoted" | "accepted" | "cancelled";
export type RequestRow = {
  id: string; buyer_id: string; store_id: string; buyer_name: string; store_name: string; maker_name: string; title: string; choice: Choice; status: RequestStatus;
  last_text: string; last_at: string; buyer_read_at: string; seller_read_at: string; created_at: string;
  pieces: { slug: string; image: string } | null;
};
export const requestColumns = "*, pieces(slug, image)";
export type Quote = { id: string; request_id: string; version: number; price: number; days: number; details: string; status: "open" | "changes" | "replaced" | "accepted" | "declined"; created_at: string };
export type Message = { id: number; sender: "buyer" | "seller" | "system"; kind: "text" | "photo" | "quote" | "event"; body: string; photo: string | null; quote_id: string | null; created_at: string };

export type OrderStatus = "placed" | "making" | "dispatched" | "delivered" | "cancelled";
export type OrderRow = {
  id: string; number: string; request_id: string | null; status: OrderStatus; total: number; name: string; phone: string; address: string; pin: string; created_at: string;
  store_name: string;
  order_items: { id: number; name: string; image: string | null; choice: Choice; details: string; days: number; unit_price: number; qty: number }[];
};
export const orderColumns = "*, order_items(*)";

export const requestWords: Record<RequestStatus, string> = { requested: "Requested", discussing: "In discussion", quoted: "Quote sent", accepted: "Accepted", cancelled: "Cancelled" };
export const orderWords: Record<OrderStatus, string> = { placed: "Confirmed", making: "Being made", dispatched: "Dispatched", delivered: "Delivered", cancelled: "Cancelled" };
export const storeWords: Record<StoreStatus, string> = { pending: "Waiting for approval", live: "Live", rejected: "Not approved", paused: "Paused" };
export const when = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
