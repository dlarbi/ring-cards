import { feedResponse } from "@/lib/feed";

/** Google Merchant Center product feed. */
export function GET() {
  return feedResponse("google");
}
