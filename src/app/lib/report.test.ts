import { test } from "node:test";
import assert from "node:assert/strict";
import { models } from "@/app/data/models";
import { POST } from "@/app/api/reports/route";
import { GET as getImage } from "@/app/report/[id]/social-image/route";
import { generateMetadata } from "@/app/report/[id]/page";
import { getSavedReport } from "@/app/lib/reports";

test("email-free report creation, privacy, rate limits and social image", async (t) => {
  const settings = { DATABASE_URL: "postgresql://test:test@example.neon.tech/test", IP_HASH_SECRET: "test-secret-that-is-at-least-32-characters", APP_URL: "https://tokenlens.example" };
  for (const [name, value] of Object.entries(settings)) {
    const original = process.env[name];
    process.env[name] = value;
    t.after(() => {
      if (original === undefined) delete process.env[name];
      else process.env[name] = original;
    });
  }
  let id = "";
  let snapshot = "";
  let decision = "allowed";
  const originalFetch = globalThis.fetch;
  t.mock.method(globalThis, "fetch", async (url: string, options?: RequestInit) => {
    if (String(url).startsWith("file:")) return originalFetch(url, options);
    assert.equal(url, "https://example.neon.tech/sql");
    const body = JSON.parse(String(options?.body));
    if (body.query.includes("tokenlens_admit")) {
      assert.equal(body.params[0], "leads");
      return Response.json({ rows: [{ decision }] });
    }
    if (body.query.startsWith("INSERT INTO reports")) {
      [id, snapshot] = body.params;
      return Response.json({ rows: [] });
    }
    assert.match(body.query, /^SELECT result::text FROM reports /);
    return Response.json({ rows: body.params[0] === id ? [{ result: snapshot }] : [] });
  });
  const model = models[0];
  const input = { workloads: [{ id: "private@example.com", provider: model.provider, modelId: model.id, monthlyRequests: 40_000, inputTokens: 1000, outputTokens: 100, taskType: "chat", qualityRequirement: "good-enough", repeatedPrefixPercentage: 50, batchEligiblePercentage: 0 }], includeCommitment: false };
  const request = () => new Request("http://localhost/api/reports", { method: "POST", body: JSON.stringify(input) });
  const response = await POST(request());
  assert.equal(response.status, 201);
  assert.equal((await response.json()).reportUrl, `https://tokenlens.example/report/${id}`);
  assert.ok(!snapshot.includes("private@example.com"));
  const result = await getSavedReport(id);
  assert.equal(result?.workloads[0].monthlyRequests, 40_000);
  assert.equal(await getSavedReport("not-a-uuid"), null);
  const metadata = await generateMetadata({ params: Promise.resolve({ id }) });
  assert.match(String(metadata.title), /estimated annual savings/);
  assert.equal(metadata.twitter && "card" in metadata.twitter && metadata.twitter.card, "summary_large_image");
  assert.match(JSON.stringify(metadata.openGraph), new RegExp(`${id}/social-image`));
  assert.ok(!JSON.stringify(metadata).includes("private@example.com"));
  const image = await getImage(new Request("http://localhost"), { params: Promise.resolve({ id }) });
  assert.equal(image.headers.get("Content-Type"), "image/png");
  const png = Buffer.from(await image.arrayBuffer());
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.equal((await getImage(new Request("http://localhost"), { params: Promise.resolve({ id: "invalid" }) })).status, 404);
  const originalId = id;
  decision = "rate-limit";
  assert.equal((await POST(request())).status, 429);
  assert.equal(id, originalId);
});
