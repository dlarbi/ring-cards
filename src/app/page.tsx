import type { Metadata } from "next";
import { VStack } from "@astryxdesign/core/Layout";
import { Catalog } from "@/components/shop/Catalog";
import { Hero } from "@/components/shop/Hero";
import { InTheBox } from "@/components/shop/InTheBox";
import { HOME_DESCRIPTION, HOME_TITLE, pageMetadata } from "@/data/site";

export const metadata: Metadata = pageMetadata({ path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION });

export default function Home() {
  return (
    <VStack as="main">
      <Hero />
      <Catalog />
      <InTheBox />
    </VStack>
  );
}
