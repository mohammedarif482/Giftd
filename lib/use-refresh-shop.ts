"use client";
import { useCallback } from "react";
import { refreshCatalogue } from "@/app/actions";
import { db } from "./supabase";

/** After changing a store or a piece, so the shop shows it now. If this fails the shop still catches up within five minutes. */
export function useRefreshShop() {
  return useCallback(async () => {
    const { data } = await db().auth.getSession();
    if (data.session) await refreshCatalogue(data.session.access_token).catch(console.error);
  }, []);
}
