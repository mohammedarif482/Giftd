import { connection } from "next/server";
import { MarketView } from "@/components/market-view";

// Rendered per request, so search and category links arrive with their results in the HTML.
export default async function Page() {
  await connection();
  return <MarketView />;
}
