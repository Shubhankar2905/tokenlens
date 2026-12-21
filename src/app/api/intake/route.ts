import { INTAKE_PROMPT } from "@/app/lib/intake-prompt";
import { intakeRequestSchema, intakeResponseSchema, normalizeIntakeResponse } from "@/app/types/intake";
import { checkAbuse, readLimitedJson, MAX_REQUEST_BYTES } from "@/app/lib/abuse-protection";

export async function POST(request: Request) {
  const { body, tooLarge } = await readLimitedJson(request, MAX_REQUEST_BYTES);
  const input = intakeRequestSchema.safeParse(body);

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || process.env.AI_INTAKE_ENABLED === "false") {
    return Response.json({ error: "AI intake is disabled. Please use the manual form below." }, { status: 503 });
  }

  // Reserve worst-case spending atomically before calling the paid model.
  const blocked = await checkAbuse(request, "intake", input.success);
  if (blocked) return blocked;
  if (tooLarge) return Response.json({ error: "Request is too large. Use a shorter description (up to 4000 characters)." }, { status: 413 });
  if (!input.success) {
    return Response.json({ error: "Enter a description between 1 and 4000 characters." }, { status: 400 });
  }

  try {
    // The API key stays on the server. Only the description and system prompt go to Groq.
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        messages: [
          { role: "system", content: INTAKE_PROMPT },
          { role: "user", content: input.data.description },
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 4096,
      }),
      signal: AbortSignal.timeout(20_000),
      redirect: "error",
    });

    if (!response.ok) {
      // Report the upstream status, not the raw provider body (which may contain user data).
      console.warn("Groq request failed, HTTP status:", response.status);
      if (response.status === 401 || response.status === 403) {
        return Response.json({ error: "Groq rejected the API key or access permissions. Check GROQ_API_KEY. You can still use the manual form." }, { status: 502 });
      }
      if (response.status === 429) {
        return Response.json({ error: "Groq rate limit reached. Try again later or use the manual form." }, { status: 429 });
      }
      return Response.json({ error: `Groq returned HTTP ${response.status}. Please use the manual form or retry later.` }, { status: 502 });
    }

    const data = await response.json();
    const choice = data?.choices?.[0];
    if (choice?.finish_reason !== "stop" || typeof choice.message?.content !== "string") {
      return Response.json({ error: "AI returned an incomplete response. Please enter your details manually." }, { status: 422 });
    }

    // Normalize harmless formatting differences, then validate with Zod.
    const result = intakeResponseSchema.safeParse(normalizeIntakeResponse(JSON.parse(choice.message.content)));
    if (!result.success) {
      // Log validation locations only, never descriptions, generated values or API keys.
      console.warn("AI intake validation failed:", result.error.issues.map((issue) => ({
        field: issue.path.join("."), code: issue.code,
      })));
      return Response.json({ error: "AI returned invalid workload data. Please use the manual form." }, { status: 422 });
    }

    return Response.json(result.data);
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    console.warn("AI intake request failed:", error instanceof Error ? error.name : "Unknown error");
    return Response.json({
      error: timedOut ? "AI extraction timed out. Please use the manual form." : "AI extraction failed. Please use the manual form.",
    }, { status: timedOut ? 504 : 502 });
  }
}
