// Stand-ins for next/link and next/navigation, so the same components run as one static page.
// Routes live in history state rather than the address, which a hosted preview may not allow changing.
import { useSyncExternalStore, type ComponentProps } from "react";
let route = "/";
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
try { history.replaceState({ route }, ""); } catch {}
addEventListener("popstate", (e) => { route = e.state?.route ?? "/"; tell(); });
function go(to: string, scroll = true) {
  route = to;
  try { history.pushState({ route }, ""); } catch {}
  tell();
  if (scroll) scrollTo(0, 0);
}
const useRoute = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => route);
export const usePathname = () => useRoute().split("?")[0];
export const useSearchParams = () => new URLSearchParams(useRoute().split("?")[1] ?? "");
export const useRouter = () => ({ push: (to: string, o?: { scroll?: boolean }) => go(to, o?.scroll !== false), replace: (to: string) => go(to) });
export default function Link({ href, scroll, ...rest }: ComponentProps<"a"> & { href: string; scroll?: boolean }) {
  return <a href="#main" {...rest} onClick={(e) => { e.preventDefault(); go(href, scroll !== false); }} />;
}
