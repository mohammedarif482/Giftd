"use server";
import { createClient } from "@supabase/supabase-js";
import { updateTag } from "next/cache";
import { CATALOGUE } from "@/lib/catalogue";
import { connected, supabaseKey, supabaseUrl } from "@/lib/supabase";

/** Shows a change to a store or piece in the shop straight away. Anyone could call this, so it checks they are signed in. */
export async function refreshCatalogue(token: string) {
  if (!connected || typeof token !== "string") return;
  const { data } = await createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth.getUser(token);
  if (data.user) updateTag(CATALOGUE);
}
