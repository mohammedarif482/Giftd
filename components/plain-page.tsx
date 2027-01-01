import type { ReactNode } from "react";

export const contactEmail = "hello@giftd.me";
export const Mail = () => <a href={`mailto:${contactEmail}`} style={{ textDecoration: "underline" }}>{contactEmail}</a>;

/** A page that is only words, like the privacy policy. Each part is a heading and what goes under it. */
export function PlainPage({ title, updated, lead, parts }: { title: string; updated: string; lead: ReactNode; parts: [string, ReactNode][] }) {
  return (
    <main className="wrap page">
      <article style={{ maxWidth: 680, display: "grid", gap: 28 }}>
        <header style={{ display: "grid", gap: 8 }}><h1 className="big">{title}</h1><p className="muted">Last updated {updated}</p><p>{lead}</p></header>
        {parts.map(([name, body]) => <section key={name} style={{ display: "grid", gap: 8 }}><h2>{name}</h2>{body}</section>)}
      </article>
    </main>
  );
}

export const List = ({ items }: { items: ReactNode[] }) => <ul style={{ listStyle: "disc", paddingLeft: 20, display: "grid", gap: 6 }}>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
