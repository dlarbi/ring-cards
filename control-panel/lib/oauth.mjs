import { createSign } from "node:crypto";

/**
 * Google service-account OAuth with the standard library only (no SDK, no deps).
 * Signs a JWT (RS256) with the account's private key and exchanges it for a
 * short-lived access token at the Google token endpoint. Tokens are cached in
 * memory per scope until shortly before they expire.
 *
 * Credentials are a service-account JSON object: { client_email, private_key }.
 * Nothing here runs at import time; a token is fetched only when a connector
 * explicitly asks for one.
 */

const TOKEN_URL = "https://oauth2.googleapis.com/token";

function base64url(input) {
  return Buffer.from(input).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Build and RS256-sign a Google OAuth assertion JWT. */
export function signServiceAccountJwt({ clientEmail, privateKey, scope, now = Math.floor(Date.now() / 1000) }) {
  if (!clientEmail || !privateKey) throw new Error("Service account is missing client_email or private_key.");
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(
    JSON.stringify({ iss: clientEmail, scope, aud: TOKEN_URL, iat: now, exp: now + 3600 }),
  );
  const signingInput = `${header}.${claim}`;
  const signature = createSign("RSA-SHA256")
    .update(signingInput)
    .sign(privateKey.replace(/\\n/g, "\n"))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `${signingInput}.${signature}`;
}

/**
 * Factory for a token provider bound to one service account. `getToken(scope)`
 * returns a cached access token or fetches a fresh one. `fetchImpl` is injected
 * so tests never touch the network.
 */
export function createGoogleTokenProvider({ credentials, fetchImpl = fetch, now = () => Date.now() }) {
  const cache = new Map(); // scope -> { token, expiresAt }

  async function getToken(scope) {
    const hit = cache.get(scope);
    if (hit && hit.expiresAt - 60_000 > now()) return hit.token;
    const assertion = signServiceAccountJwt({
      clientEmail: credentials.client_email,
      privateKey: credentials.private_key,
      scope,
      now: Math.floor(now() / 1000),
    });
    const body = new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    });
    const res = await fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`Google token endpoint returned non-JSON (HTTP ${res.status}).`);
    }
    if (!res.ok || !json.access_token) {
      const detail = json.error_description || json.error || `HTTP ${res.status}`;
      throw new Error(`Google OAuth failed: ${detail}`);
    }
    cache.set(scope, { token: json.access_token, expiresAt: now() + (json.expires_in || 3600) * 1000 });
    return json.access_token;
  }

  return { getToken };
}

/**
 * Parse service-account credentials from either inline JSON (env
 * GOOGLE_SERVICE_ACCOUNT_JSON) or a file path (GOOGLE_APPLICATION_CREDENTIALS).
 * Returns null when neither is set. Never logs the key.
 */
export function loadServiceAccount({ inlineJson, filePath, readFileSync } = {}) {
  let raw = null;
  if (inlineJson && inlineJson.trim()) raw = inlineJson;
  else if (filePath && filePath.trim() && readFileSync) {
    try {
      raw = readFileSync(filePath, "utf8");
    } catch {
      return null;
    }
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed.client_email || !parsed.private_key) return null;
    return parsed;
  } catch {
    return null;
  }
}
