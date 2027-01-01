"use client";
import type { FormEvent } from "react";
import { Gate, useAuth } from "./auth";
import { DeliveryFields, readDelivery } from "./delivery";
import { useAct } from "./shop";

function Details() {
  const { user, profile, saveProfile } = useAuth();
  const { busy, act } = useAct();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const details = readDelivery(e.currentTarget);
    void act(() => saveProfile(details), "Your details are saved");
  };
  return (
    <>
      <h1 className="big">Account</h1>
      <p className="lead">Signed in with {user!.email || `+${user!.phone}`}. Makers see your name when you message them, and your address once you order.</p>
      <form onSubmit={submit} className="form panel">
        <DeliveryFields known={profile} optional />
        <button className="btn solid go" disabled={busy}>Save details</button>
      </form>
    </>
  );
}
export const AccountView = () => <main className="wrap page narrow"><Gate why="Your details and orders are kept with your account."><Details /></Gate></main>;
