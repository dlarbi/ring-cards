"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { VStack } from "@astryxdesign/core/Layout";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";

const TOKEN_KEY = "ring-cards-giveaway-admin-token";

type Phase = "need-token" | "loading" | "ready" | "failed";

export function GiveawayEntriesAdmin() {
  const [token, setToken] = useState("");
  const [phase, setPhase] = useState<Phase>("need-token");
  const [list, setList] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [count, setCount] = useState(0);

  const load = useCallback(async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setPhase("need-token");
      setError("Paste the admin token from the server env.");
      return;
    }

    setToken(trimmed);
    setPhase("loading");
    setError(null);

    try {
      const response = await fetch(`/api/giveaway/entries?token=${encodeURIComponent(trimmed)}`);
      const body = await response.text();
      if (!response.ok) {
        setPhase("failed");
        setError(body.trim() || "Could not load entries.");
        return;
      }

      window.sessionStorage.setItem(TOKEN_KEY, trimmed);
      const emails = body
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      setList(emails.join("\n"));
      setCount(emails.length);
      setPhase("ready");
    } catch {
      setPhase("failed");
      setError("Could not reach the server. Try again in a moment.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function restore() {
      const saved = window.sessionStorage.getItem(TOKEN_KEY)?.trim() ?? "";
      if (!saved) return;
      // Yield so restore setState is not synchronous inside the effect body.
      await Promise.resolve();
      if (cancelled) return;
      await load(saved);
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, [load]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void load(token);
  }

  function clearToken() {
    window.sessionStorage.removeItem(TOKEN_KEY);
    setToken("");
    setList("");
    setCount(0);
    setError(null);
    setPhase("need-token");
  }

  return (
    <VStack gap={5} width="100%" maxWidth={560}>
      <VStack gap={2}>
        <Heading level={1}>Giveaway entries</Heading>
        <Text type="supporting" color="secondary" textWrap="pretty">
          Paste the admin token once. This tab keeps it in session storage so you can refresh the list.
        </Text>
      </VStack>

      {(phase === "failed" || (phase === "need-token" && error)) && error ? (
        <Banner status="error" title="Could not open the list" description={error} />
      ) : null}

      {phase === "ready" ? (
        <VStack gap={4} width="100%">
          <Banner
            status="success"
            title={count === 1 ? "1 email on file" : `${count} emails on file`}
            description="Copy the list below, or open the CSV link with the same token."
          />
          <TextArea label="Emails" value={list || "(none yet)"} onChange={() => undefined} rows={16} isReadOnly />
          <Button label="Clear token on this tab" variant="secondary" size="md" width="fit" onClick={clearToken} />
        </VStack>
      ) : (
        <form noValidate onSubmit={onSubmit}>
          <VStack gap={4}>
            <FormLayout defaultOptionality="required">
              <TextInput
                label="Admin token"
                type="password"
                autoComplete="off"
                placeholder="GIVEAWAY_ADMIN_TOKEN"
                value={token}
                onChange={setToken}
              />
            </FormLayout>
            <Button
              label={phase === "loading" ? "Loading…" : "Show entries"}
              variant="primary"
              size="lg"
              type="submit"
              isDisabled={phase === "loading"}
              width="fit"
            />
          </VStack>
        </form>
      )}
    </VStack>
  );
}
