import { emailProblem } from "@/data/checkout";
import type { GiveawayEntryRequest, GiveawayEntryResponse } from "@/data/giveaway";
import { appendGiveawayEntry, type StoredGiveawayEntry } from "@/lib/giveaway-entries";
import { sendGiveawayConfirmation } from "@/lib/giveaway-mail";

const fail = (message: string, status = 400) =>
  Response.json({ status: "failed", message } satisfies GiveawayEntryResponse, { status });

/** Optional outbound ping (Zapier, etc.). Failures do not reject the entry. */
async function notifyWebhook(entry: StoredGiveawayEntry): Promise<void> {
  const webhook = process.env.GIVEAWAY_NOTIFY_WEBHOOK?.trim();
  if (!webhook) return;
  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ source: "ring-cards-giveaway", ...entry }),
    });
  } catch {
    // Entry is already on disk; notification is best-effort.
  }
}

/**
 * Records a giveaway email. Validates server-side, appends one JSON line to the
 * durable store, then best-effort confirmation mail + optional webhook.
 */
export async function POST(request: Request) {
  let body: Partial<GiveawayEntryRequest>;
  try {
    body = await request.json();
  } catch {
    return fail("Send the entry as JSON.");
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const problem = emailProblem(email);
  if (problem) return fail(problem);

  const entry: StoredGiveawayEntry = {
    email,
    createdAt: new Date().toISOString(),
  };

  try {
    await appendGiveawayEntry(entry);
  } catch {
    return fail("Could not save your entry. Try again in a moment.", 503);
  }

  await sendGiveawayConfirmation(entry);
  await notifyWebhook(entry);

  return Response.json({
    status: "ready",
    message: "You are entered. We will email the winner.",
  } satisfies GiveawayEntryResponse);
}
