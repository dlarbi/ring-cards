"use client";

import { useEffect, useState } from "react";
import { VStack } from "@astryxdesign/core/Layout";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { TextInput } from "@astryxdesign/core/TextInput";
import { emailProblem } from "@/data/checkout";
import type { GiveawayEntryResponse } from "@/data/giveaway";
import { trackGiveawaySubmit, trackGiveawayView } from "@/lib/analytics";

type Phase = "idle" | "submitting" | "ready" | "failed";

/**
 * Giveaway entry UI deliberately avoids a `<form>` so GA4 Enhanced Measurement
 * does not fire automatic `form_start` / `form_submit`. Custom events:
 * `giveaway_view` / `giveaway_submit`.
 */
export function GiveawayEntry() {
  const [email, setEmail] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [serverMessage, setServerMessage] = useState<string | null>(null);

  useEffect(() => {
    trackGiveawayView();
  }, []);

  const fieldError = attempted ? emailProblem(email) : undefined;

  async function submitEntry() {
    if (phase === "submitting") return;
    setAttempted(true);
    const problem = emailProblem(email);
    if (problem) {
      setPhase("idle");
      setServerMessage(null);
      return;
    }

    setPhase("submitting");
    setServerMessage(null);

    try {
      const response = await fetch("/api/giveaway", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const payload = (await response.json()) as GiveawayEntryResponse;
      if (!response.ok || payload.status !== "ready") {
        setPhase("failed");
        setServerMessage(payload.message || "Could not enter. Try again.");
        return;
      }
      trackGiveawaySubmit();
      setPhase("ready");
      setServerMessage(payload.message);
    } catch {
      setPhase("failed");
      setServerMessage("Could not reach the server. Try again in a moment.");
    }
  }

  if (phase === "ready") {
    return (
      <Banner
        status="success"
        title="You are entered"
        description={serverMessage ?? "We will email the winner."}
      />
    );
  }

  return (
    <VStack gap={4} width="100%" maxWidth={400}>
      {phase === "failed" && serverMessage ? (
        <Banner status="error" title="Entry did not go through" description={serverMessage} />
      ) : null}
      <VStack gap={4}>
        <FormLayout defaultOptionality="required">
          <TextInput
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            value={email}
            onChange={setEmail}
            onEnter={() => void submitEntry()}
            status={fieldError ? { type: "error", message: fieldError } : undefined}
          />
        </FormLayout>
        <Button
          label={phase === "submitting" ? "Entering…" : "Enter the giveaway"}
          variant="primary"
          size="lg"
          type="button"
          isDisabled={phase === "submitting"}
          width="fit"
          onClick={() => void submitEntry()}
        />
      </VStack>
    </VStack>
  );
}
