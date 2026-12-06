import type { Metadata } from "next";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { GiveawayEntriesAdmin } from "@/components/shop/GiveawayEntriesAdmin";
import { GIVEAWAY_PATH } from "@/data/giveaway";
import { SITE_NAME } from "@/data/site";

export const metadata: Metadata = {
  title: `Giveaway entries | ${SITE_NAME}`,
  description: "Token-gated giveaway emails and checkout abandon survey results.",
  robots: { index: false, follow: false },
  alternates: { canonical: `${GIVEAWAY_PATH}/entries` },
};

export default function GiveawayEntriesPage() {
  return (
    <VStack as="main">
      <HStack as="section" justify="center">
        <VStack width="100%" maxWidth={1200} paddingInline={4} paddingBlockStart={8} paddingBlockEnd={10}>
          <GiveawayEntriesAdmin />
        </VStack>
      </HStack>
    </VStack>
  );
}
