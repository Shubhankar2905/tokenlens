import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { queryDatabase } from "./db";

export const MAX_REQUEST_BYTES = 32_000;

// Trust only an infrastructure-set IP header, never an arbitrary client header.
function getClientHash(request: Request) {
  const secret = process.env.IP_HASH_SECRET;
  if (!secret || secret.length < 32) throw new Error("IP_HASH_SECRET must be configured");
  const header = process.env.VERCEL === "1" ? "x-vercel-forwarded-for" : process.env.TRUSTED_IP_HEADER;
  let address = header ? request.headers.get(header)?.trim() : undefined;
  if (!address || !isIP(address)) address = "shared-unknown-ip";
  else if (isIP(address) === 6) address = new URL(`http://[${address}]`).hostname;
  return createHmac("sha256", secret).update(address).digest("hex");
}

export async function checkAbuse(request: Request, endpoint: "intake" | "leads", reserveBudget = false) {
  try {
    const [row] = await queryDatabase<{ decision: string }>(
      "SELECT tokenlens_admit($1, $2, $3::boolean) AS decision", [endpoint, getClientHash(request), String(reserveBudget)],
    );
    if (row?.decision === "allowed") return null;
    if (row?.decision === "rate-limit") {
      return Response.json({ error: "Too many requests. Wait a minute and try again." }, { status: 429, headers: { "Retry-After": "60" } });
    }
    if (row?.decision === "budget-limit") {
      return Response.json({ error: "The daily AI budget has been reached. Try again after the budget becomes available, or use the manual calculator." }, { status: 429 });
    }
    throw new Error("Unexpected admission result");
  } catch (error) {
    // Keep the public message generic, but give developers a safe hint in the server terminal.
    if (!process.env.IP_HASH_SECRET || process.env.IP_HASH_SECRET.length < 32) {
      console.error("[TokenLens] IP_HASH_SECRET is missing or too short.");
    } else if (!process.env.DATABASE_URL) {
      console.error("[TokenLens] DATABASE_URL is missing.");
    } else {
      const errorName = error instanceof Error ? error.name : "UnknownError";
      console.error(`[TokenLens] ${endpoint} admission failed (${errorName}). Check the Neon connection and db/schema.sql.`);
    }
    // Fail closed: never call the paid service if budget protection is unavailable.
    return Response.json({ error: endpoint === "intake" ? "AI protection is unavailable. Please use the manual calculator." : "Lead capture is temporarily unavailable. Please try again later." }, { status: 503 });
  }
}

// Bound the actual request body, even when a caller omits Content-Length.
export async function readLimitedJson(request: Request, maxBytes: number): Promise<{ body: unknown; tooLarge: boolean }> {
  if (Number(request.headers.get("content-length")) > maxBytes) {
    // Reject a declared oversized request without reading the body.
    void request.body?.cancel().catch(() => undefined);
    return { body: null, tooLarge: true };
  }
  if (!request.body) return { body: null, tooLarge: false };
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => undefined);
        return { body: null, tooLarge: true };
      }
      text += decoder.decode(value, { stream: true });
    }
    return { body: JSON.parse(text + decoder.decode()), tooLarge: false };
  } catch {
    return { body: null, tooLarge: false };
  }
}
