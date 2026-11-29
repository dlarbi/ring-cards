import { VStack } from "@astryxdesign/core/Layout";
import { Catalog } from "@/components/shop/Catalog";
import { Hero } from "@/components/shop/Hero";

export default function Home() {
  return (
    <VStack as="main">
      <Hero />
      <Catalog />
    </VStack>
  );
}
