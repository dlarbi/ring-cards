import { feedResponse } from "@/lib/feed";

/** Pinterest catalog feed. */
export function GET() {
  return feedResponse("pinterest");
}
