import { notFound } from "next/navigation";
import { StoreView } from "@/components/store-view";
import { allStores, getStore } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => allStores().map(({ slug }) => ({ slug }));
export const generateMetadata = async ({ params }: Props) => ({ title: getStore((await params).slug)?.name });
export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!getStore(slug)) notFound();
  return <StoreView key={slug} slug={slug} />;
}
