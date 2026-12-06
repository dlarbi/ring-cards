import type { LanderSlug } from "@/data/landers";
import type { OfferCampaignId, OfferLine } from "@/data/offers";
import { issueOfferQuote } from "@/data/offers-server";

type QuoteBody = {
  campaignId?: OfferCampaignId;
  line?: Partial<OfferLine>;
  landerSlug?: LanderSlug;
  posterIds?: string[];
};

/**
 * Issues a signed merchandise offer quote. Checkout re-verifies the claim and
 * applies the discount server-side; the client never chooses its own price.
 */
export async function POST(request: Request) {
  let body: QuoteBody;
  try {
    body = await request.json();
  } catch {
    return Response.json({ status: "failed", message: "Send the offer as JSON." }, { status: 400 });
  }

  const campaignId = body.campaignId;
  if (campaignId === "lander_collection") {
    const result = issueOfferQuote({
      campaignId,
      landerSlug: body.landerSlug,
      posterIds: Array.isArray(body.posterIds) ? body.posterIds : undefined,
    });
    if (!result.ok) {
      return Response.json(
        { status: "failed", message: result.message, blockedReason: result.blockedReason },
        { status: 400 },
      );
    }
    return Response.json({ status: "ready", claim: result.claim });
  }

  if (campaignId !== "pdp_stall" && campaignId !== "returning_bag") {
    return Response.json({ status: "failed", message: "Unknown offer." }, { status: 400 });
  }

  const line = body.line;
  if (
    !line ||
    typeof line.posterId !== "string" ||
    typeof line.sizeId !== "string" ||
    typeof line.finishId !== "string" ||
    typeof line.frameId !== "string" ||
    typeof line.quantity !== "number" ||
    !Number.isInteger(line.quantity)
  ) {
    return Response.json({ status: "failed", message: "Offer line is incomplete." }, { status: 400 });
  }

  const result = issueOfferQuote({
    campaignId,
    line: {
      posterId: line.posterId,
      sizeId: line.sizeId as OfferLine["sizeId"],
      finishId: line.finishId as OfferLine["finishId"],
      frameId: line.frameId as OfferLine["frameId"],
      quantity: line.quantity,
    },
  });

  if (!result.ok) {
    return Response.json(
      { status: "failed", message: result.message, blockedReason: result.blockedReason },
      { status: 400 },
    );
  }

  return Response.json({ status: "ready", claim: result.claim });
}
