import { VStack } from "@astryxdesign/core/Layout";
import { Catalog } from "@/components/shop/Catalog";
import { Hero } from "@/components/shop/Hero";
import { InTheBox } from "@/components/shop/InTheBox";

export default function Home() {
  return (
    <VStack as="main">
      <Hero />
      <Catalog />
      <InTheBox />
    </VStack>
  );
}
