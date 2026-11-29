import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Center } from "@astryxdesign/core/Center";
import { Spinner } from "@astryxdesign/core/Spinner";
import { ProductView } from "@/components/shop/ProductView";
import { POSTERS, posterFor } from "@/data/posters";

type Params = PageProps<"/poster/[slug]">["params"];

export function generateStaticParams() {
  return POSTERS.map(poster => ({ slug: poster.id }));
}

export async function generateMetadata({ params }: PageProps<"/poster/[slug]">): Promise<Metadata> {
  const poster = posterFor((await params).slug);
  if (!poster) return {};
  return { title: `${poster.title} print`, description: poster.blurb };
}

async function Poster({ params }: { params: Params }) {
  const poster = posterFor((await params).slug);
  if (!poster) notFound();
  return <ProductView posterId={poster.id} />;
}

export default function PosterPage({ params }: PageProps<"/poster/[slug]">) {
  return (
    <Suspense
      fallback={
        <Center axis="both" minHeight="60vh">
          <Spinner size="lg" label="Loading print…" />
        </Center>
      }>
      <Poster params={params} />
    </Suspense>
  );
}
