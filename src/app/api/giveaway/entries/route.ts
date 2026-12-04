import { adminTokenMatches, readGiveawayEntries } from "@/lib/giveaway-entries";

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
 * Token-gated email list for Dean. Default: plain text, one address per line.
 * `?format=csv` adds a tiny spreadsheet header.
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

  let entries;
  try {
    entries = await readGiveawayEntries();
  } catch {
    return new Response("Could not read entries.\n", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  const url = new URL(request.url);
  const format = (url.searchParams.get("format") ?? "text").trim().toLowerCase();

  if (format === "csv") {
    const lines = ["email,createdAt", ...entries.map((e) => `${csvCell(e.email)},${csvCell(e.createdAt)}`)];
    return new Response(`${lines.join("\n")}\n`, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  }

  const body = entries.map((e) => e.email).join("\n");
  return new Response(body ? `${body}\n` : "", {
    status: 200,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
