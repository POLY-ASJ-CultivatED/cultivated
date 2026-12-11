import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";

process.env.SESSION_SECRET = "test-secret";
process.env.GITHUB_TOKEN = "gh-test";
process.env.MEMBERS = JSON.stringify({ "AAAA-1111": "Shawn", "BBBB-2222": "Andrew", "CCCC-3333": "Leo" });

const { signSession } = await import("../functions/_lib/session.mjs");
const { normalizeItem } = await import("../functions/_lib/session.mjs");
const work = (await import("../functions/work.mjs")).default;
const mine = (await import("../functions/mine.mjs")).default;

const realFetch = globalThis.fetch;
let manifest = { items: [] };
let puts = [];
let deletes = [];

function b64(s) { return Buffer.from(s, "utf8").toString("base64"); }

function mockFetch() {
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    const method = (opts.method || "GET").toUpperCase();
    if (u.includes("/contents/uploads/index.json")) {
      if (method === "GET") return new Response(JSON.stringify({ sha: "sha-1", content: b64(JSON.stringify(manifest)) }), { status: 200 });
      if (method === "PUT") {
        const body = JSON.parse(opts.body);
        puts.push(body);
        manifest = JSON.parse(Buffer.from(body.content, "base64").toString("utf8"));
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
    }
    if (method === "GET" && u.includes("/contents/")) return new Response(JSON.stringify({ sha: "sha-x" }), { status: 200 });
    if (method === "DELETE") { deletes.push(u.split("/contents/")[1]); return new Response("{}", { status: 200 }); }
    if (u.endsWith("/issues")) return new Response(JSON.stringify({ ok: true }), { status: 201 });
    return new Response("{}", { status: 404 });
  };
}

const cookieFor = async (name) => "ce_sess=" + (await signSession(name, process.env.SESSION_SECRET));

function call(handler, body, cookie) {
  const headers = { "content-type": "application/json" };
  if (cookie) headers.cookie = cookie;
  return handler(new Request("https://example.test/api", { method: "POST", headers, body: JSON.stringify(body) }));
}

before(() => { mockFetch(); });
after(() => { globalThis.fetch = realFetch; });
beforeEach(() => {
  puts = []; deletes = [];
  manifest = {
    items: [
      {
        id: "w1", title: "老作品", desc: "旧说明", kind: "image", ext: "jpg", size: 1000,
        by: "Shawn", uploader: "Shawn", coAuthors: [], at: "2026-12-01T00:00:00.000Z",
        file: "w1.jpg", storage: "repo", url: "uploads/raw/w1.jpg"
      },
      {
        id: "w2", title: "别人的", uploader: "Andrew", by: "Andrew", at: "2026-12-01T00:00:00.000Z",
        files: [
          { url: "uploads/raw/w2-1.jpg", name: "a.jpg", ext: "jpg", kind: "image", size: 10 },
          { url: "uploads/raw/w2-2.pdf", name: "b.pdf", ext: "pdf", kind: "pdf", size: 20 }
        ],
        cover: "uploads/raw/w2-1.jpg", hidden: false, kind: "image", ext: "jpg", size: 10, url: "uploads/raw/w2-1.jpg"
      }
    ]
  };
});

test("老条目读出来补成新形状：files / cover / hidden", () => {
  const it = normalizeItem({ id: "x", kind: "image", ext: "jpg", size: 9, url: "uploads/raw/x.jpg", file: "x.jpg" });
  assert.equal(it.files.length, 1);
  assert.equal(it.files[0].url, "uploads/raw/x.jpg");
  assert.equal(it.cover, "uploads/raw/x.jpg");
  assert.equal(it.hidden, false);
});

test("本人可以改标题和说明", async () => {
  const res = await call(work, { id: "w2", title: "改过的标题", desc: "新说明" }, await cookieFor("Andrew"));
  assert.equal(res.status, 200);
  const saved = manifest.items.find((i) => i.id === "w2");
  assert.equal(saved.title, "改过的标题");
  assert.ok(puts.length >= 1);
});

test("不是自己的作品改不了（403）", async () => {
  const res = await call(work, { id: "w2", title: "盗改" }, await cookieFor("Leo"));
  assert.equal(res.status, 403);
  assert.equal(manifest.items.find((i) => i.id === "w2").title, "别人的");
});

test("封面只能选作品里已有的文件", async () => {
  const bad = await call(work, { id: "w1", cover: "uploads/raw/other.jpg" }, await cookieFor("Shawn"));
  assert.equal(bad.status, 400);
  const ok = await call(work, { id: "w2", cover: "uploads/raw/w2-2.pdf" }, await cookieFor("Andrew"));
  assert.equal(ok.status, 200);
  assert.equal(manifest.items.find((i) => i.id === "w2").cover, "uploads/raw/w2-2.pdf");
});

test("隐藏是软删除，记录还在", async () => {
  const res = await call(work, { id: "w1", hidden: true }, await cookieFor("Shawn"));
  assert.equal(res.status, 200);
  assert.equal(manifest.items.find((i) => i.id === "w1").hidden, true);
  assert.equal(manifest.items.length, 2);
});

test("删文件会同步删仓库里的 blob，并换掉封面", async () => {
  const res = await call(work, { id: "w2", removeFile: "uploads/raw/w2-1.jpg" }, await cookieFor("Andrew"));
  assert.equal(res.status, 200);
  const saved = manifest.items.find((i) => i.id === "w2");
  assert.equal(saved.files.length, 1);
  assert.equal(saved.files[0].url, "uploads/raw/w2-2.pdf");
  assert.equal(saved.cover, null);
  assert.ok(deletes.includes("uploads/raw/w2-1.jpg"));
});

test("最后一个文件不许删，提示用隐藏", async () => {
  const res = await call(work, { id: "w1", removeFile: "uploads/raw/w1.jpg" }, await cookieFor("Shawn"));
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /至少留一个文件/);
});

test("/api/mine 只返回自己的", async () => {
  const res = await mine(new Request("https://example.test/api", { headers: { cookie: await cookieFor("Andrew") } }));
  const data = await res.json();
  assert.equal(data.items.length, 1);
  assert.equal(data.items[0].id, "w2");
});
