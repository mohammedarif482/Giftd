"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { img } from "@/lib/data";
import { Gate, useAuth } from "./auth";
import { useCatalogue } from "./catalogue";
import { Inbox } from "./inbox";
import { RequestForm } from "./request-form";
import { StoryPhoto } from "./story-photo";
import { Icon } from "./ui";

function Mine() {
  const { buying, reloadChats } = useAuth();
  const openId = useSearchParams().get("request") ?? "";
  if (!buying.length) return <div className="empty"><Icon name="chat" /><h1 className="big">No messages yet</h1><p>Find a personalised piece and tell its maker how you’d like it.</p><Link href="/?category=personalised#shelves" className="btn solid go">See personalised pieces</Link></div>;
  return <><h1 className="big">Messages</h1><Inbox list={buying} side="buyer" base="/messages" openId={openId} onChange={reloadChats} /></>;
}

export function MessagesView() {
  const params = useSearchParams();
  const { getStore, getPiece } = useCatalogue();
  // ?store= starts a new conversation, about a piece if there is one
  const store = getStore(params.get("store") ?? "");
  const asked = getPiece(params.get("piece") ?? ""), piece = asked?.store === store?.slug ? asked : undefined;
  if (store) return (
    <main className="wrap page narrow">
      <h1 className="big">Message {store.maker}</h1>
      <div className="panel">
        <p className="new-to"><StoryPhoto store={store} /><Link href={`/stores/${store.slug}`}>{store.name}</Link></p>
        {piece && <span className="msg-piece"><img src={img(piece.image)} alt="" />About {piece.name}</span>}
        <RequestForm key={store.slug} store={store} piece={piece} />
      </div>
    </main>
  );
  return <main className="wrap page"><Gate why="Your conversations with makers are kept with your account."><Mine /></Gate></main>;
}
