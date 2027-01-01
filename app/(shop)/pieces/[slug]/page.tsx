import { notFound } from "next/navigation";
import { PieceView } from "@/components/piece-view";
import { loadCatalogue } from "@/lib/catalogue";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await loadCatalogue()).pieces.map(({ slug }) => ({ slug }));
const find = async (slug: string) => (await loadCatalogue()).pieces.find((x) => x.slug === slug);
export const generateMetadata = async ({ params }: Props) => ({ title: (await find((await params).slug))?.name });
export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!(await find(slug))) notFound();
  return <PieceView key={slug} slug={slug} />;
}
