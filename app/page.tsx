import { MarketView } from "@/components/market-view";

// Rendered per request, so search and category links arrive with their results in the HTML.
export const dynamic = "force-dynamic";
export default function Page() { return <MarketView />; }
