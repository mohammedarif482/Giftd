"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { makeCatalogue, type Catalogue, type Piece, type Store } from "@/lib/data";

const Ctx = createContext<Catalogue | null>(null);
/** Everything on sale, loaded once by the root layout. Fine for hundreds of pieces; page through it on the server before it is thousands. */
export function CatalogueProvider({ stores, pieces, children }: { stores: Store[]; pieces: Piece[]; children: ReactNode }) {
  const catalogue = useMemo(() => makeCatalogue(stores, pieces), [stores, pieces]);
  return <Ctx.Provider value={catalogue}>{children}</Ctx.Provider>;
}
export const useCatalogue = () => useContext(Ctx)!;
