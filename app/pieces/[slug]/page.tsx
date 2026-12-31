import { notFound } from "next/navigation";
import { PieceView } from "@/components/piece-view";
import { allPieces, getPiece } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => allPieces().map(({ slug }) => ({ slug }));
export const generateMetadata = async ({ params }: Props) => ({ title: getPiece((await params).slug)?.name });
export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!getPiece(slug)) notFound();
  return <PieceView key={slug} slug={slug} />;
}
