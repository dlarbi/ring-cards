"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { VStack } from "@astryxdesign/core/Layout";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Table } from "@astryxdesign/core/Table";

const TOKEN_KEY = "ring-cards-giveaway-admin-token";

type Phase = "need-token" | "loading" | "ready" | "failed";

type SurveyCount = {
  reasonId: string;
  reasonLabel: string;
  count: number;
};

type SurveyRow = {
  at: string;
  reasonId: string;
  reasonLabel: string;
  note?: string;
  offerId?: string;
  path?: string;
};

type SurveyPayload = {
  total: number;
  counts: SurveyCount[];
  recent: SurveyRow[];
};

const countColumns = [
  {
    key: "reason",
    header: "Reason",
    renderCell: (row: SurveyCount) => row.reasonLabel,
  },
  {
    key: "count",
    header: "Count",
    align: "end" as const,
    renderCell: (row: SurveyCount) => String(row.count),
  },
];

const recentColumns = [
  {
    key: "at",
    header: "When",
    renderCell: (row: SurveyRow) => formatWhen(row.at),
  },
  {
    key: "reason",
    header: "Reason",
    renderCell: (row: SurveyRow) => row.reasonLabel,
  },
  {
    key: "note",
    header: "Note",
    renderCell: (row: SurveyRow) => row.note || "",
  },
  {
    key: "path",
    header: "Path",
    renderCell: (row: SurveyRow) => row.path || "",
  },
];

function formatWhen(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-US", {
    timeZone: "America/Detroit",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function csvHref(token: string, resource?: "survey"): string {
  const params = new URLSearchParams({ token, format: "csv" });
  if (resource) params.set("resource", resource);
  return `/api/giveaway/entries?${params.toString()}`;
}

export function GiveawayEntriesAdmin() {
  const [token, setToken] = useState("");
  const [phase, setPhase] = useState<Phase>("need-token");
  const [list, setList] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [survey, setSurvey] = useState<SurveyPayload | null>(null);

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
      const [entriesResponse, surveyResponse] = await Promise.all([
        fetch(`/api/giveaway/entries?token=${encodeURIComponent(trimmed)}`),
        fetch(`/api/giveaway/entries?resource=survey&token=${encodeURIComponent(trimmed)}`),
      ]);

      const entriesBody = await entriesResponse.text();
      if (!entriesResponse.ok) {
        setPhase("failed");
        setError(entriesBody.trim() || "Could not load entries.");
        setSurvey(null);
        return;
      }

      if (!surveyResponse.ok) {
        const surveyError = (await surveyResponse.text()).trim();
        setPhase("failed");
        setError(surveyError || "Could not load survey responses.");
        setSurvey(null);
        return;
      }

      const surveyJson = (await surveyResponse.json()) as SurveyPayload;
      window.sessionStorage.setItem(TOKEN_KEY, trimmed);
      const emails = entriesBody
        .split("\n")
        .map(line => line.trim())
        .filter(Boolean);
      setList(emails.join("\n"));
      setCount(emails.length);
      setSurvey({
        total: typeof surveyJson.total === "number" ? surveyJson.total : 0,
        counts: Array.isArray(surveyJson.counts) ? surveyJson.counts : [],
        recent: Array.isArray(surveyJson.recent) ? surveyJson.recent : [],
      });
      setPhase("ready");
    } catch {
      setPhase("failed");
      setError("Could not reach the server. Try again in a moment.");
      setSurvey(null);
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
    setSurvey(null);
    setError(null);
    setPhase("need-token");
  }

  return (
    <VStack gap={5} width="100%" maxWidth={720}>
      <VStack gap={2}>
        <Heading level={1}>Giveaway entries</Heading>
        <Text type="supporting" color="secondary" textWrap="pretty">
          Paste the admin token once. This tab keeps it in session storage so you can refresh giveaway emails and
          checkout abandon survey counts.
        </Text>
      </VStack>

      {(phase === "failed" || (phase === "need-token" && error)) && error ? (
        <Banner status="error" title="Could not open the list" description={error} />
      ) : null}

      {phase === "ready" ? (
        <VStack gap={8} width="100%">
          <VStack as="section" gap={4} width="100%" aria-labelledby="giveaway-emails">
            <Heading level={2} id="giveaway-emails">
              Giveaway emails
            </Heading>
            <Banner
              status="success"
              title={count === 1 ? "1 email on file" : `${count} emails on file`}
              description="Copy the list below, or download the CSV with the same token."
            />
            <TextArea label="Emails" value={list || "(none yet)"} onChange={() => undefined} rows={12} isReadOnly />
            <Text type="supporting">
              <Link href={csvHref(token)} hasUnderline>
                Download emails CSV
              </Link>
            </Text>
          </VStack>

          <VStack as="section" gap={4} width="100%" aria-labelledby="abandon-survey">
            <Heading level={2} id="abandon-survey">
              Checkout abandon survey
            </Heading>
            <Banner
              status="success"
              title={
                survey && survey.total === 1
                  ? "1 survey response"
                  : `${survey?.total ?? 0} survey responses`
              }
              description="Counts by reason, then the most recent rows. No email or payment data is stored here."
            />
            <Table
              data={survey?.counts ?? []}
              columns={countColumns}
              idKey="reasonId"
              density="compact"
              dividers="rows"
            />
            <VStack gap={2} width="100%">
              <Heading level={3}>Recent responses</Heading>
              {survey && survey.recent.length > 0 ? (
                <Table
                  data={survey.recent.map((row, index) => ({ ...row, id: `${row.at}-${index}` }))}
                  columns={recentColumns}
                  idKey="id"
                  density="compact"
                  dividers="rows"
                />
              ) : (
                <Text color="secondary">No survey responses yet.</Text>
              )}
            </VStack>
            <Text type="supporting">
              <Link href={csvHref(token, "survey")} hasUnderline>
                Download survey CSV
              </Link>
            </Text>
          </VStack>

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
