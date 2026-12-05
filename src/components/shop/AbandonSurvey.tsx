"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { VStack } from "@astryxdesign/core/Layout";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  ABANDON_SURVEY_REASONS,
  type AbandonReasonId,
  type AbandonSurveyResponse,
} from "@/data/abandon-survey";
import { trackAbandonSurvey } from "@/lib/analytics";

const DISMISS_KEY = "ring-cards.abandon-survey.dismissed";
const SEEN_CHECKOUT_KEY = "ring-cards.abandon-survey.seen-checkout";
const OFFER_ID_KEY = "ring-cards.active-offer-id";
const IDLE_MS = 90_000;

function readAttribution() {
  if (typeof window === "undefined") return undefined;
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get("utm_source") ?? undefined;
    const utmMedium = params.get("utm_medium") ?? undefined;
    const utmCampaign = params.get("utm_campaign") ?? undefined;
    if (!utmSource && !utmMedium && !utmCampaign) return undefined;
    return { utmSource, utmMedium, utmCampaign };
  } catch {
    return undefined;
  }
}

function readOfferId(): string | undefined {
  try {
    return window.sessionStorage.getItem(OFFER_ID_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

function wasDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function markDismissed() {
  try {
    window.sessionStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // ignore
  }
}

/**
 * Soft optional sheet after leaving checkout or sitting idle on checkout.
 * No email / address / payment capture.
 */
export function AbandonSurvey() {
  const pathname = usePathname();
  const [isOpen, setOpen] = useState(false);
  const [reasonId, setReasonId] = useState<AbandonReasonId | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (wasDismissed()) return;

    if (pathname?.startsWith("/checkout") && pathname !== "/checkout/confirmation") {
      try {
        window.sessionStorage.setItem(SEEN_CHECKOUT_KEY, "1");
      } catch {
        // ignore
      }
      const idle = window.setTimeout(() => {
        if (!wasDismissed()) setOpen(true);
      }, IDLE_MS);
      return () => window.clearTimeout(idle);
    }

    let seen = false;
    try {
      seen = window.sessionStorage.getItem(SEEN_CHECKOUT_KEY) === "1";
    } catch {
      seen = false;
    }
    if (seen && pathname && !pathname.startsWith("/checkout")) {
      const open = window.setTimeout(() => {
        if (!wasDismissed()) setOpen(true);
      }, 0);
      return () => window.clearTimeout(open);
    }
  }, [pathname]);

  const close = () => {
    markDismissed();
    setOpen(false);
  };

  const submit = async () => {
    if (!reasonId || busy) return;
    const reason = ABANDON_SURVEY_REASONS.find(entry => entry.id === reasonId);
    if (!reason) return;
    const offerId = readOfferId();
    setBusy(true);
    try {
      trackAbandonSurvey({
        reason: reason.label,
        offerId,
        path: pathname ?? undefined,
      });
      const response = await fetch("/api/abandon-survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reasonId,
          reasonLabel: reason.label,
          note: note.trim() || undefined,
          offerId,
          path: pathname,
          attribution: readAttribution(),
        }),
      });
      const result = (await response.json()) as AbandonSurveyResponse;
      if (result.status === "ready") setDone(true);
    } catch {
      // Still dismiss; survey is optional.
    } finally {
      setBusy(false);
      markDismissed();
      window.setTimeout(() => setOpen(false), 700);
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onOpenChange={open => (open ? setOpen(true) : close())} label="Quick question" padding={5}>
      <VStack gap={4}>
        {done ? (
          <>
            <Heading level={2}>Thanks</Heading>
            <Text color="secondary">That helps us improve checkout.</Text>
            <Button label="Close" variant="primary" onClick={close} />
          </>
        ) : (
          <>
            <VStack gap={2}>
              <Heading level={2}>Before you go</Heading>
              <Text color="secondary">Optional. What made you leave checkout?</Text>
            </VStack>
            <VStack gap={2}>
              {ABANDON_SURVEY_REASONS.map(reason => (
                <Button
                  key={reason.id}
                  label={reason.label}
                  variant={reasonId === reason.id ? "primary" : "secondary"}
                  onClick={() => setReasonId(reason.id)}
                />
              ))}
            </VStack>
            {reasonId === "other" ? (
              <TextInput
                label="Anything else? (optional)"
                value={note}
                onChange={setNote}
                isOptional
              />
            ) : null}
            <VStack gap={2}>
              <Button label={busy ? "Sending…" : "Send"} variant="primary" isDisabled={!reasonId || busy} onClick={submit} />
              <Button label="No thanks" variant="ghost" onClick={close} />
            </VStack>
          </>
        )}
      </VStack>
    </BottomSheet>
  );
}
