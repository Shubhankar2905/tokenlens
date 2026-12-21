// Neon exposes PostgreSQL queries over HTTPS. Keep DATABASE_URL server-side.
// Every SQL value is sent separately as a parameter, never interpolated into SQL.
export async function queryDatabase<T>(query: string, params: (string | null)[] = []): Promise<T[]> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Database is not configured");
  const url = new URL(connectionString);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname.endsWith('.neon.tech')) {
    throw new Error("Use a Neon PostgreSQL connection string");
  }
  const response = await fetch(`https://${url.hostname}/sql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Neon-Connection-String": connectionString,
      "Neon-Raw-Text-Output": "true",
      "Neon-Array-Mode": "false",
    },
    body: JSON.stringify({ query, params }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) {
    // Log only the HTTP status and PostgreSQL error code, never credentials or query values.
    const errorBody = await response.json().catch(() => null);
    const code = typeof errorBody?.code === "string" && /^[A-Z0-9]{5}$/.test(errorBody.code)
      ? errorBody.code : "unknown";
    console.error(`[TokenLens] Neon request failed: HTTP ${response.status}, PostgreSQL code ${code}`);
    if (code === "42883" || code === "42P01") {
      console.error("[TokenLens] Check that db/schema.sql has been executed on the configured Neon database.");
    }
    throw new Error("Database request failed");
  }
  const data = await response.json();
  if (!Array.isArray(data.rows)) throw new Error("Invalid database response");
  return data.rows as T[];
}
