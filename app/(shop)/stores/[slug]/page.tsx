import { notFound } from "next/navigation";
import { StoreView } from "@/components/store-view";
import { loadCatalogue } from "@/lib/catalogue";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = async () => (await loadCatalogue()).stores.map(({ slug }) => ({ slug }));
const find = async (slug: string) => (await loadCatalogue()).stores.find((x) => x.slug === slug);
export const generateMetadata = async ({ params }: Props) => ({ title: (await find((await params).slug))?.name });
export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!(await find(slug))) notFound();
  return <StoreView key={slug} slug={slug} />;
}
