import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { after, before, test } from "node:test";

// 不用 node:test 的 mock.module：Node 22.3 起它需要 --experimental-test-module-mocks，
// 裸 `node --test netlify/tests/*.test.mjs` 会直接报 mock.module is not a function。
// registerHooks 是稳定 API，同一命令行下就能把 @netlify/blobs 换成本地内存实现。
const stores = new Map();
globalThis.__ceTestBlobStores = stores;

const fakeBlobsSource = `
const stores = globalThis.__ceTestBlobStores;
export function getStore(options) {
  const name = typeof options === "string" ? options : options.name;
  if (!stores.has(name)) stores.set(name, new Map());
  const data = stores.get(name);
  return {
    async setJSON(key, value) { data.set(key, JSON.parse(JSON.stringify(value))); },
    async getJSON(key) { return data.has(key) ? JSON.parse(JSON.stringify(data.get(key))) : null; },
    async list({ prefix = "" } = {}) {
      return { blobs: [...data.keys()].filter((key) => key.startsWith(prefix)).map((key) => ({ key })) };
    },
    async delete(key) { data.delete(key); }
  };
}
`;
const fakeBlobsUrl = "data:text/javascript;base64," + Buffer.from(fakeBlobsSource).toString("base64");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@netlify/blobs") return { url: fakeBlobsUrl, shortCircuit: true };
    return nextResolve(specifier, context);
  }
});

const SITE_ORIGIN = "https://poly-asj-cultivated.github.io";
const FOREIGN_ORIGIN = "https://evil.example";

const feedback = await import("../functions/feedback.mjs");
const { cleanupFeedback, feedbackExpiresAt, privateStore } = await import("../functions/_lib/feedback.mjs");
const realFetch = globalThis.fetch;
let githubCalls = [];

before(() => {
  githubCalls = [];
  globalThis.fetch = async (url, options = {}) => {
    githubCalls.push({ url: String(url), options, body: options.body ? JSON.parse(options.body) : null });
    return new Response(JSON.stringify({ number: 42, html_url: "https://github.com/ShawnSun-debug/cultivated/issues/42" }), {
      status: 201,
      headers: { "content-type": "application/json" }
    });
  };
});
after(() => { globalThis.fetch = realFetch; });

function request(body, headers = {}) {
  return new Request("https://cultivated-upload.netlify.app/api/feedback", {
    method: "POST",
    headers: { "content-type": "application/json", origin: SITE_ORIGIN, "x-nf-client-connection-ip": headers.ip || "test-ip", ...headers },
    body: JSON.stringify(body)
  });
}

function preflight(origin) {
  return feedback.default(new Request("https://cultivated-upload.netlify.app/api/feedback", {
    method: "OPTIONS",
    headers: origin ? { origin } : {}
  }));
}

const valid = {
  name: "Private Name",
  contact: "private@example.test",
  message: "The Artifacts filter is confusing.",
  source: "works.html",
  lang: "en",
  website: ""
};

test("OPTIONS for the live site origin returns CORS headers", async () => {
  const res = await preflight(SITE_ORIGIN);
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), SITE_ORIGIN);
  assert.match(res.headers.get("access-control-allow-methods") || "", /\bPOST\b/);
  assert.match(res.headers.get("access-control-allow-methods") || "", /\bOPTIONS\b/);
  assert.equal(res.headers.get("access-control-allow-headers"), "content-type");
  assert.match(res.headers.get("vary") || "", /\bOrigin\b/);
});

test("OPTIONS never echoes a foreign origin", async () => {
  const res = await preflight(FOREIGN_ORIGIN);
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), null);
  assert.match(res.headers.get("vary") || "", /\bOrigin\b/);
});

test("OPTIONS without an Origin header stays headerless", async () => {
  const res = await preflight("");
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), null);
});

test("POST from the live site carries the CORS header", async () => {
  const res = await feedback.default(request({ ...valid, message: "   " }, { ip: "cors-allowed" }));
  assert.equal(res.status, 400);
  assert.equal(res.headers.get("access-control-allow-origin"), SITE_ORIGIN);
});

test("POST from a foreign origin processes the request but exposes no CORS header", async () => {
  const res = await feedback.default(request({ ...valid, message: "   " }, { ip: "cors-foreign", origin: FOREIGN_ORIGIN }));
  assert.equal(res.status, 400);
  assert.equal(res.headers.get("access-control-allow-origin"), null);
});

test("valid feedback creates a body-only public Issue and a complete private record", async () => {
  const res = await feedback.default(request(valid, { ip: "privacy-test" }));
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.ok, true);
  assert.equal(githubCalls.length, 1);
  assert.deepEqual(githubCalls[0].body, {
    title: "Site feedback · " + new Date().toISOString().slice(0, 10),
    body: valid.message,
    labels: ["feedback"]
  });
  const { blobs } = await privateStore().list({ prefix: "fb-" });
  assert.equal(blobs.length, 1);
  const record = await privateStore().getJSON(blobs[0].key);
  assert.equal(record.name, valid.name);
  assert.equal(record.contact, valid.contact);
  assert.equal(record.source, valid.source);
  assert.equal(record.message, valid.message);
  assert.equal(record.issueUrl, "https://github.com/ShawnSun-debug/cultivated/issues/42");
  assert.equal(record.expiresAt, feedbackExpiresAt(Date.parse(record.createdAt)));
});

test("honeypot silently rejects bots without creating an Issue", async () => {
  const before = githubCalls.length;
  const res = await feedback.default(request({ ...valid, website: "spam", message: "spam" }, { ip: "honeypot" }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
  assert.equal(githubCalls.length, before);
});

test("empty feedback is rejected", async () => {
  const res = await feedback.default(request({ ...valid, message: "   " }, { ip: "empty" }));
  assert.equal(res.status, 400);
});

test("rate limit allows five then returns 429", async () => {
  for (let i = 0; i < 5; i++) {
    const res = await feedback.default(request({ ...valid, message: "rate " + i }, { ip: "rate-test" }));
    assert.equal(res.status, 200);
  }
  const res = await feedback.default(request(valid, { ip: "rate-test" }));
  assert.equal(res.status, 429);
});

test("cleanup removes expired private records and expired rate keys", async () => {
  const now = Date.now();
  await privateStore().setJSON("fb-expired", { createdAt: new Date(now - 91 * 86400000).toISOString(), expiresAt: now - 1000 });
  await privateStore().setJSON("fb-fresh", { createdAt: new Date(now).toISOString(), expiresAt: now + 86400000 });
  const rates = (await import("../functions/_lib/feedback.mjs")).rateStore();
  await rates.setJSON("rate:expired", { resetAt: now - 1000 });
  await rates.setJSON("rate:fresh", { resetAt: now + 1000 });
  const removed = await cleanupFeedback();
  assert.equal(removed, 1);
  assert.equal(await privateStore().getJSON("fb-expired"), null);
  assert.ok(await privateStore().getJSON("fb-fresh"));
  assert.equal(await rates.getJSON("rate:expired"), null);
  assert.ok(await rates.getJSON("rate:fresh"));
});
