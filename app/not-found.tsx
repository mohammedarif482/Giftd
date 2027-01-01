import Link from "next/link";

export default function NotFound() {
  return <main className="wrap page"><div className="empty"><h1 className="big">This page isn’t here</h1><p>The piece or store may have been taken down.</p><Link href="/" className="btn solid go">Browse the market</Link></div></main>;
}
