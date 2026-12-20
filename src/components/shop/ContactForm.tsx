"use client";

import { useState, type FormEvent } from "react";
import { VStack } from "@astryxdesign/core/Layout";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  CONTACT_MESSAGE_MAX,
  contactProblems,
  type ContactMessageResponse,
} from "@/data/contact";

type Phase = "idle" | "submitting" | "ready" | "failed";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [serverMessage, setServerMessage] = useState<string | null>(null);

  const problems = attempted ? contactProblems({ name, email, message }) : {};

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    const next = contactProblems({ name, email, message });
    if (next.name || next.email || next.message) {
      setPhase("idle");
      setServerMessage(null);
      return;
    }

    setPhase("submitting");
    setServerMessage(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }),
      });
      const payload = (await response.json()) as ContactMessageResponse;
      if (!response.ok || payload.status !== "ready") {
        setPhase("failed");
        setServerMessage(payload.message || "Could not send. Try again.");
        return;
      }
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
        title="Message sent"
        description={serverMessage ?? "We reply within 1 business day."}
      />
    );
  }

  return (
    <VStack gap={4} width="100%" maxWidth={480}>
      {phase === "failed" && serverMessage ? (
        <Banner status="error" title="Message did not send" description={serverMessage} />
      ) : null}
      <form noValidate onSubmit={onSubmit}>
        <VStack gap={4}>
          <FormLayout defaultOptionality="required">
            <TextInput
              label="Name"
              autoComplete="name"
              value={name}
              onChange={setName}
              status={problems.name ? { type: "error", message: problems.name } : undefined}
            />
            <TextInput
              label="Email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              value={email}
              onChange={setEmail}
              status={problems.email ? { type: "error", message: problems.email } : undefined}
            />
            <TextArea
              label="Message"
              value={message}
              onChange={setMessage}
              rows={6}
              maxLength={CONTACT_MESSAGE_MAX}
              status={problems.message ? { type: "error", message: problems.message } : undefined}
            />
          </FormLayout>
          <Button
            label={phase === "submitting" ? "Sending…" : "Send message"}
            variant="primary"
            size="lg"
            type="submit"
            isDisabled={phase === "submitting"}
            width="fit"
          />
        </VStack>
      </form>
    </VStack>
  );
}
