import { VStack } from "@astryxdesign/core/Layout";
import { BagSheet } from "@/components/shop/BagSheet";
import { Catalog } from "@/components/shop/Catalog";
import { Heritage } from "@/components/shop/Heritage";
import { Hero } from "@/components/shop/Hero";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { SiteFooter } from "@/components/shop/SiteFooter";
import { SiteHeader } from "@/components/shop/SiteHeader";
import { SizeSheet } from "@/components/shop/SizeSheet";

export default function Home() {
  return (
    <ShopProvider>
      <SiteHeader />
      <VStack as="main">
        <Hero />
        <Catalog />
        <Heritage />
      </VStack>
      <SiteFooter />
      <SizeSheet />
      <BagSheet />
    </ShopProvider>
  );
}
