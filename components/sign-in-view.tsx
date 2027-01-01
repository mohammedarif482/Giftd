"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { connected, db } from "@/lib/supabase";
import { useAuth } from "./auth";
import { useAct } from "./shop";
import { Icon } from "./ui";

// Only ever back to a page of ours. Browsers drop tabs and line breaks from addresses, so "/<tab>/other.site" has to be refused too.
const safe = (next: string | null) => (next && /^\/(?![/\\])[^\\\u0000-\u001f]*$/.test(next) ? next : "/");
// Ten digits is an Indian number without its country code
const full = (phone: string) => { const d = phone.replace(/[^\d]/g, ""); return d.length === 10 ? `+91${d}` : `+${d}`; };

export function SignInView() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safe(params.get("next"));
  const { ready, user } = useAuth();
  const { busy, error, act } = useAct();
  const [sentTo, setSentTo] = useState("");
  useEffect(() => { if (ready && user) router.replace(next); }, [ready, user, next, router]);

  if (!connected) return <main className="wrap page"><div className="empty"><Icon name="profile" /><h1 className="big">Sign-in isn’t connected yet</h1><p>Add the Supabase keys to .env.local to turn on accounts, orders and messages. The README has the steps.</p></div></main>;
  if (!ready || user) return <main className="wrap page" aria-busy="true" />;

  const google = () => act(async () => {
    const { error: e } = await db().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/sign-in?next=${encodeURIComponent(next)}` } });
    if (e) throw new Error("Google sign-in couldn’t start. Try again.");
  });
  const sendCode = async (phone: string) => {
    const { error: e } = await db().auth.signInWithOtp({ phone });
    if (e) { console.error(e); throw new Error(e.status === 429 ? "Too many codes asked for. Wait a minute and try again." : "We couldn’t text that number. Check it and try again."); }
  };
  const submitPhone = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const phone = full(String(new FormData(e.currentTarget).get("tel")));
    void act(async () => { await sendCode(phone); setSentTo(phone); });
  };
  const submitCode = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const token = String(new FormData(e.currentTarget).get("code")).trim();
    void act(async () => {
      const { error: wrong } = await db().auth.verifyOtp({ phone: sentTo, token, type: "sms" });
      if (wrong) throw new Error("That code isn’t right, or it has expired.");
    });
  };
  return (
    <main className="wrap page narrow">
      <h1 className="big">Sign in</h1>
      <p className="lead">New here? The same steps make your account.</p>
      <div className="panel">
        {(error || params.get("error")) && <p className="error" role="alert">{error || "Google sign-in didn’t finish. Try again."}</p>}
        {!sentTo ? (
          <>
            <button type="button" className="btn line wide" disabled={busy} onClick={google}>Continue with Google</button>
            <p className="or"><span>or</span></p>
            <form className="form" onSubmit={submitPhone}>
              <label>Mobile number<input key="tel" name="tel" type="tel" required autoComplete="tel" inputMode="tel" placeholder="98765 43210" pattern="\+?[0-9][0-9 \-]{8,17}" title="A mobile number. Add the country code if it isn’t Indian" /></label>
              <button className="btn solid go wide" disabled={busy}>Text me a code</button>
            </form>
          </>
        ) : (
          <form className="form" onSubmit={submitCode}>
            <p>We sent a code to <b>{sentTo}</b>.</p>
            <label>Code<input key="code" name="code" required autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} title="The six digits we sent" /></label>
            <button className="btn solid go wide" disabled={busy}>Sign in</button>
            <div className="btns"><button type="button" className="btn line grow" disabled={busy} onClick={() => act(() => sendCode(sentTo), "We sent a new code")}>Send again</button><button type="button" className="btn line grow" onClick={() => setSentTo("")}>Change number</button></div>
          </form>
        )}
      </div>
    </main>
  );
}
