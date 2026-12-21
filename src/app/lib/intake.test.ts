import { test } from "node:test";
import assert from "node:assert/strict";
import { intakeResponseSchema, normalizeIntakeResponse } from "@/app/types/intake";
import { workloadSchema, workloadStorageSchema } from "@/app/types/workload";
import { models } from "@/app/data/models";
import { POST } from "@/app/api/intake/route";
import { POST as submitLead } from "@/app/api/leads/route";
import { MAX_REQUEST_BYTES, readLimitedJson } from "@/app/lib/abuse-protection";

const model = models[0];
const draft = {
  provider: model.provider,
  modelId: model.id,
  monthlyRequests: 1000,
  inputTokens: 200,
  outputTokens: 100,
  taskType: "chat",
  qualityRequirement: "good-enough",
  repeatedPrefixPercentage: 0,
  batchEligiblePercentage: 0,
  inferredFields: ["inputTokens", "outputTokens"],
};

test("accepts multiple workloads and preserves inferred labels in storage", () => {
  const result = intakeResponseSchema.parse({ workloads: [draft, draft] });
  assert.equal(result.workloads.length, 2);
  const saved = workloadStorageSchema.parse({ ...result.workloads[0], id: "1" });
  assert.deepEqual(saved.inferredFields, draft.inferredFields);
});

test("rejects invalid model IDs, negative tokens and invalid percentages", () => {
  for (const invalid of [{ modelId: "invented" }, { inputTokens: -1 }, { batchEligiblePercentage: 101 }, { inferredFields: ["price"] }]) {
    assert.equal(intakeResponseSchema.safeParse({ workloads: [{ ...draft, ...invalid }] }).success, false);
  }
});

test("missing fields remain editable but cannot be calculated", () => {
  const result = intakeResponseSchema.parse({ workloads: [{ ...draft, monthlyRequests: "" }] });
  assert.equal(workloadSchema.safeParse({ ...result.workloads[0], id: "1" }).success, false);
});

test("normalizes AI display names, numeric strings and missing values without inventing IDs", () => {
  const result = intakeResponseSchema.parse(normalizeIntakeResponse({ workloads: [{ ...draft,
    provider: model.provider.toUpperCase(), modelId: model.name, monthlyRequests: "1000", qualityRequirement: null,
  }] }));
  assert.equal(result.workloads[0].modelId, model.id);
  assert.equal(result.workloads[0].monthlyRequests, 1000);
  assert.equal(result.workloads[0].qualityRequirement, "");
  assert.equal(intakeResponseSchema.safeParse(normalizeIntakeResponse({ workloads: [{ ...draft, modelId: "invented" }] })).success, false);
});

test("AI disabled, invalid output, timeout and successful extraction", async (t) => {
  const previousKey = process.env.GROQ_API_KEY;
  const previousEnabled = process.env.AI_INTAKE_ENABLED;
  const previousDatabase = process.env.DATABASE_URL;
  const previousHashSecret = process.env.IP_HASH_SECRET;
  t.after(() => {
    if (previousKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = previousKey;
    if (previousEnabled === undefined) delete process.env.AI_INTAKE_ENABLED;
    else process.env.AI_INTAKE_ENABLED = previousEnabled;
    if (previousDatabase === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDatabase;
    if (previousHashSecret === undefined) delete process.env.IP_HASH_SECRET;
    else process.env.IP_HASH_SECRET = previousHashSecret;
  });
  process.env.GROQ_API_KEY = "test-key";
  process.env.AI_INTAKE_ENABLED = "false";
  process.env.DATABASE_URL = "postgresql://test:test@example.neon.tech/test";
  process.env.IP_HASH_SECRET = "test-secret-that-is-at-least-32-characters";
  const request = () => new Request("http://localhost/api/intake", { method: "POST", body: JSON.stringify({ description: "1000 chats" }) });
  let mode = "valid";
  let decision = "allowed";
  let groqCalls = 0;
  const mock = t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    const body = JSON.parse(String(options.body));
    // Simulate Neon admission results without contacting the database or paid API.
    if (url.endsWith(".neon.tech/sql")) {
      assert.match(body.query, /tokenlens_admit/);
      if (decision === "unavailable") return new Response(null, { status: 503 });
      return Response.json({ rows: [{ decision }] });
    }
    assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
    groqCalls++;
    assert.equal(body.response_format.type, "json_object");
    if (mode === "unauthorized") return new Response(null, { status: 401 });
    if (mode === "limited") return new Response(null, { status: 429 });
    if (mode === "timeout") throw new DOMException("Timed out", "TimeoutError");
    const workload = mode === "invalid" ? { ...draft, inputTokens: -1 } : draft;
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ workloads: [workload] }) } }] });
  });
  assert.equal((await POST(request())).status, 503);
  assert.equal(mock.mock.callCount(), 0);
  process.env.AI_INTAKE_ENABLED = "true";
  assert.equal((await POST(request())).status, 200);
  mode = "invalid";
  assert.equal((await POST(request())).status, 422);
  mode = "timeout";
  assert.equal((await POST(request())).status, 504);
  mode = "unauthorized";
  assert.match((await (await POST(request())).json()).error, /API key/);
  mode = "limited";
  assert.equal((await POST(request())).status, 429);

  const previousGroqCalls = groqCalls;
  decision = "budget-limit";
  const capped = await POST(request());
  assert.equal(capped.status, 429);
  assert.match((await capped.json()).error, /daily AI budget/);

  decision = "rate-limit";
  const limited = await POST(request());
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("Retry-After"), "60");
  assert.equal((await submitLead(new Request("http://localhost/api/leads", { method: "POST", body: "{}" }))).status, 429);

  decision = "unavailable";
  assert.equal((await POST(request())).status, 503);
  decision = "allowed";
  const oversized = () => new Request("http://localhost/api/intake", { method: "POST", body: "x".repeat(MAX_REQUEST_BYTES + 1) });
  assert.equal((await POST(oversized())).status, 413);
  assert.equal((await submitLead(oversized())).status, 413);
  const tooLong = new Request("http://localhost/api/intake", { method: "POST", body: JSON.stringify({ description: "x".repeat(4001) }) });
  assert.equal((await POST(tooLong)).status, 400);
  assert.equal(groqCalls, previousGroqCalls);
});

test("request body limit counts bytes and does not trust Content-Length", async () => {
  const body = JSON.stringify({ description: "ééé" });
  const request = new Request("http://localhost/api/intake", { method: "POST", headers: { "Content-Length": "1" }, body });
  assert.equal((await readLimitedJson(request, body.length)).tooLarge, true);
});
