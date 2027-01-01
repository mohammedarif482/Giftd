import { createClient } from "@supabase/supabase-js";

// Both of these are meant to be public. What someone can read or do is decided by the database, see supabase/migrations.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const connected = !!supabaseUrl && !!supabaseKey;

const inBrowser = typeof window !== "undefined";
const client = connected ? createClient(supabaseUrl, supabaseKey, { auth: { flowType: "pkce", persistSession: inBrowser, autoRefreshToken: inBrowser, detectSessionInUrl: inBrowser } }) : null;

/** The browser's connection. Only for code that runs after someone could sign in, so never before checking "connected". */
export function db() {
  if (!client) throw new Error("Giftd isn’t connected to its database yet.");
  return client;
}

type Failure = { message: string; code?: string };
/** Errors raised by our own database functions (P0001) are written for people. Anything else gets a plain sentence. */
export function explain(error: Failure): Error {
  if (error.code === "P0001") return new Error(error.message);
  console.error(error);
  return new Error("Something went wrong. Check your connection and try again.");
}

/** Calls one of the functions in part 5 of the migration */
export async function call<T = void>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw explain(error);
  return data as T;
}

/** Waits for a change to be saved, or throws something that can be shown */
export async function save(query: PromiseLike<{ error: Failure | null }>) {
  const { error } = await query;
  if (error) throw explain(error);
}

/** Waits for a query and hands back its rows, or throws something that can be shown */
export async function rows<T>(query: PromiseLike<{ data: unknown; error: Failure | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw explain(error);
  return data as T;
}
