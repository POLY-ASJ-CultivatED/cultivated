import { createHash } from "node:crypto";
import { json, REPO } from "./_lib/session.mjs";
import { feedbackExpiresAt, privateStore, rateStore } from "./_lib/feedback.mjs";

export const config = { path: "/api/feedback", method: ["POST", "OPTIONS"] };

// 只放行线上站点来源：预检和应答都带 ACAO；其他来源不回显，也不写 `*`。
// 本地预览不再放行，浏览器里试反馈会拿不到跨域头，属预期。
const SITE_ORIGIN = "https://poly-asj.github.io";
const LEGACY_ORIGIN = "https://poly-asj-cultivated.github.io";   // 组织改名前的地址，仍可能有人从旧标签页提交
const ALLOWED_ORIGINS = new Set([SITE_ORIGIN, LEGACY_ORIGIN]);
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;

function cors(req) {
  const origin = req.headers.get("origin");
  const headers = {
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "600",
    "vary": "Origin"
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) headers["access-control-allow-origin"] = origin;
  return headers;
}

function reply(req, body, status = 200) {
  return json(body, status, cors(req));
}

function clientKey(req) {
  const ip = req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "local";
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

async function rateLimit(req) {
  const store = rateStore();
  const key = "rate:" + clientKey(req);
  const now = Date.now();
  const current = await store.getJSON(key).catch(() => null);
  if (!current || Number(current.resetAt || 0) <= now) {
    await store.setJSON(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (Number(current.count || 0) >= MAX_PER_WINDOW) return false;
  await store.setJSON(key, { count: Number(current.count || 0) + 1, resetAt: Number(current.resetAt) });
  return true;
}

function issueTitle(lang, date) {
  return lang === "zh" ? `网站反馈 · ${date}` : `Site feedback · ${date}`;
}

export default async function handler(req) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return reply(req, { error: "Method not allowed" }, 405);

  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > 16 * 1024) return reply(req, { error: "反馈太长" }, 413);

  let data;
  try {
    data = await req.json();
  } catch {
    return reply(req, { error: "没有收到有效反馈" }, 400);
  }
  if (String(data.website || "").trim()) return reply(req, { ok: true });

  const message = String(data.message || "").trim();
  const name = String(data.name || "").trim().slice(0, 80);
  const contact = String(data.contact || "").trim().slice(0, 160);
  const source = String(data.source || "").trim().replace(/[^a-zA-Z0-9._/-]/g, "").slice(0, 120);
  const lang = data.lang === "zh" ? "zh" : "en";
  if (!message) return reply(req, { error: "请先写下反馈内容" }, 400);
  if (message.length > 3000) return reply(req, { error: "反馈不能超过 3000 字" }, 413);
  if (!await rateLimit(req)) return reply(req, { error: "发送太频繁，请 10 分钟后再试" }, 429);

  const now = new Date();
  const id = `${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 10)}`;
  const date = now.toISOString().slice(0, 10);
  const issueRes = await fetch(`https://api.github.com/repos/${REPO}/issues`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "user-agent": "ce-feedback",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      title: issueTitle(lang, date),
      body: message,
      labels: ["feedback"]
    })
  });
  if (!issueRes.ok) return reply(req, { error: "GitHub 暂时没有接收成功，请稍后再试" }, 502);
  const issue = await issueRes.json();

  const record = {
    id,
    name,
    contact,
    message,
    source,
    lang,
    createdAt: now.toISOString(),
    expiresAt: feedbackExpiresAt(now.getTime()),
    issueNumber: issue.number,
    issueUrl: issue.html_url
  };
  try {
    await privateStore().setJSON("fb-" + id, record);
  } catch {
    return reply(req, { error: "反馈已公开，但私下信息保存失败，请联系 Shawn" }, 502);
  }
  return reply(req, { ok: true, issueUrl: issue.html_url, issueNumber: issue.number });
}
