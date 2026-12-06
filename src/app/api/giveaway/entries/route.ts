import { adminTokenMatches, readGiveawayEntries } from "@/lib/giveaway-entries";
import {
  countAbandonSurveyReasons,
  readAbandonSurveyRows,
  type StoredAbandonSurveyRow,
} from "@/lib/abandon-survey-store";

const RECENT_LIMIT = 25;

function tokenFrom(request: Request): string | null {
  const url = new URL(request.url);
  const query = url.searchParams.get("token")?.trim();
  if (query) return query;

  const header = request.headers.get("authorization")?.trim() ?? "";
  const bearer = /^Bearer\s+(.+)$/i.exec(header);
  if (bearer?.[1]) return bearer[1].trim();
  return null;
}

/**
 * Token-gated admin list for Dean.
 * Default: giveaway emails, plain text, one address per line.
 * `?format=csv` → email CSV.
 * `?resource=survey` → abandon survey JSON (counts + recent rows).
 * `?resource=survey&format=csv` → abandon survey CSV.
 */
export async function GET(request: Request) {
  if (!process.env.GIVEAWAY_ADMIN_TOKEN?.trim()) {
    return new Response("Giveaway admin token is not configured.\n", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  if (!adminTokenMatches(tokenFrom(request))) {
    return new Response("Unauthorized.\n", {
      status: 401,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const url = new URL(request.url);
  const resource = (url.searchParams.get("resource") ?? "emails").trim().toLowerCase();
  const format = (url.searchParams.get("format") ?? "").trim().toLowerCase();

  if (resource === "survey") {
    return surveyResponse(format);
  }

  if (resource !== "emails") {
    return new Response("Unknown resource. Use emails or survey.\n", {
      status: 400,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  let entries;
  try {
    entries = await readGiveawayEntries();
  } catch {
    return new Response("Could not read entries.\n", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  if (format === "csv") {
    const lines = ["email,createdAt", ...entries.map(e => `${csvCell(e.email)},${csvCell(e.createdAt)}`)];
    return new Response(`${lines.join("\n")}\n`, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  const body = entries.map(e => e.email).join("\n");
  return new Response(body ? `${body}\n` : "", {
    status: 200,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

async function surveyResponse(format: string): Promise<Response> {
  let rows: StoredAbandonSurveyRow[];
  try {
    rows = await readAbandonSurveyRows();
  } catch {
    return new Response("Could not read survey responses.\n", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  if (format === "csv") {
    const lines = [
      "at,reasonId,reasonLabel,note,offerId,path,utmSource,utmMedium,utmCampaign",
      ...rows.map(row =>
        [
          csvCell(row.at),
          csvCell(row.reasonId),
          csvCell(row.reasonLabel),
          csvCell(row.note ?? ""),
          csvCell(row.offerId ?? ""),
          csvCell(row.path ?? ""),
          csvCell(row.attribution?.utmSource ?? ""),
          csvCell(row.attribution?.utmMedium ?? ""),
          csvCell(row.attribution?.utmCampaign ?? ""),
        ].join(","),
      ),
    ];
    return new Response(`${lines.join("\n")}\n`, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  const recent = [...rows].reverse().slice(0, RECENT_LIMIT);
  return Response.json(
    {
      total: rows.length,
      counts: countAbandonSurveyReasons(rows),
      recent,
    },
    {
      status: 200,
      headers: { "cache-control": "no-store" },
    },
  );
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
