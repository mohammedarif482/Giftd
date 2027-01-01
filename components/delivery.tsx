import type { Profile } from "@/lib/types";

export type Delivery = { name: string; phone: string; address: string; pin: string };
export const readDelivery = (form: HTMLFormElement): Delivery => {
  const data = new FormData(form);
  const read = (key: string) => String(data.get(key) ?? "").trim();
  return { name: read("name"), phone: read("tel"), address: read("address"), pin: read("pin") };
};

/** Where to send an order. The same fields for the bag, an accepted quote and the account page. */
export function DeliveryFields({ known, optional }: { known?: Profile | null; optional?: boolean }) {
  return (
    <>
      <label>Full name<input name="name" required maxLength={80} autoComplete="name" pattern=".*\S.*" defaultValue={known?.name} /></label>
      <label>Mobile number<input name="tel" type="tel" required={!optional} autoComplete="tel" inputMode="tel" pattern="\+?[0-9][0-9 \-]{8,17}" title="A mobile number, like +91 98765 43210" defaultValue={known?.phone} /></label>
      <label>Delivery address<textarea name="address" required={!optional} minLength={5} maxLength={400} rows={3} autoComplete="street-address" defaultValue={known?.address} /></label>
      <label>PIN code<input name="pin" required={!optional} inputMode="numeric" pattern="[1-9][0-9]{5}" title="Six digit PIN code" autoComplete="postal-code" defaultValue={known?.pin} /></label>
    </>
  );
}
