import { test } from "node:test";
import assert from "node:assert/strict";
import { intakeResponseSchema, normalizeIntakeResponse } from "@/app/types/intake";
import { workloadSchema, workloadStorageSchema } from "@/app/types/workload";
import { models } from "@/app/data/models";
import { POST } from "@/app/api/intake/route";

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
  t.after(() => {
    if (previousKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = previousKey;
    if (previousEnabled === undefined) delete process.env.AI_INTAKE_ENABLED;
    else process.env.AI_INTAKE_ENABLED = previousEnabled;
  });
  process.env.GROQ_API_KEY = "test-key";
  process.env.AI_INTAKE_ENABLED = "false";
  const request = () => new Request("http://localhost/api/intake", { method: "POST", body: JSON.stringify({ description: "1000 chats" }) });
  let mode = "valid";
  const mock = t.mock.method(globalThis, "fetch", async (_url: string, options: RequestInit) => {
    const body = JSON.parse(String(options.body));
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
});
