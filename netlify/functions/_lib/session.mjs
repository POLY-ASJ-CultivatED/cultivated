// 共用：会话签名、邀请码、GitHub 写入
// 运行时：Netlify Functions v2（标准 Request/Response）

export const REPO = process.env.REPO || "Poly-ASJ/cultivated";
const BRANCH = process.env.BRANCH || "main";
const COOKIE = "ce_sess";
const MAX_DAYS = 90;

const enc = new TextEncoder();

function b64url(bytes) {
  let s = "";
  const b = new Uint8Array(bytes);
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64url(str) {
  const pad = str.length % 4 ? "=".repeat(4 - (str.length % 4)) : "";
  const raw = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function key(secret) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signSession(name, secret) {
  const body = b64url(enc.encode(JSON.stringify({ n: name, t: Date.now() })));
  const sig = await crypto.subtle.sign("HMAC", await key(secret), enc.encode(body));
  return body + "." + b64url(sig);
}

export async function readSession(request) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;
  const raw = cookie(request, COOKIE);
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(secret), unb64url(sig), enc.encode(body));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(unb64url(body)));
    if (!data.n || !data.t) return null;
    if (Date.now() - data.t > MAX_DAYS * 864e5) return null;
    return { name: data.n };
  } catch {
    return null;
  }
}

export function cookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return "";
}

export function sessionCookie(value, maxAge) {
  return `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export function members() {
  try {
    return JSON.parse(process.env.MEMBERS || "{}");
  } catch {
    return {};
  }
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}

async function gh(method, path, body) {
  const res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "user-agent": "ce-upload",
      "content-type": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  return res;
}

export async function getFileSha(path) {
  const res = await gh("GET", `/contents/${path}?ref=${BRANCH}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`读 ${path} 失败：${res.status}`);
  const data = await res.json();
  return data.sha;
}

export async function putFile(path, base64, message, sha) {
  const body = { message, content: base64, branch: BRANCH };
  if (sha) body.sha = sha;
  const res = await gh("PUT", `/contents/${path}`, body);
  return res.ok;
}

export async function readJson(path) {
  const res = await gh("GET", `/contents/${path}?ref=${BRANCH}`);
  if (res.status === 404) return { data: { items: [] }, sha: null };
  if (!res.ok) throw new Error(`读 ${path} 失败：${res.status}`);
  const meta = await res.json();
  const text = new TextDecoder().decode(unb64url(meta.content.replace(/\n/g, "")));
  return { data: JSON.parse(text), sha: meta.sha };
}

export async function appendManifest(item) {
  for (let i = 0; i < 3; i++) {
    const { data, sha } = await readJson("uploads/index.json");
    if (!Array.isArray(data.items)) data.items = [];
    data.items.unshift(item);
    const ok = await putFile(
      "uploads/index.json",
      Buffer.from(JSON.stringify(data, null, 1) + "\n", "utf8").toString("base64"),
      `upload: ${item.title} (${item.by})`,
      sha
    );
    if (ok) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

export const LIMITS = { max: 6 * 1024 * 1024, repo: 6 * 1024 * 1024 };

// 有人上传时开一条 issue：GitHub 会按通知设置发邮件/推送到手机
export async function notify(item) {
  const body = [
    `**提交人**：${item.by}`,
    `**类型**：${item.kind}（.${item.ext}，${(item.size / 1024 / 1024).toFixed(1)} MB）`,
    item.desc ? `**说明**：${item.desc}` : "",
    `**时间**：${item.at}`,
    `**文件**：\`${item.url}\``,
    "",
    `直接看：[成果库](https://poly-asj.github.io/cultivated/artifacts/)`
  ].filter(Boolean).join("\n");

  const res = await fetch(`https://api.github.com/repos/${REPO}/issues`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "user-agent": "ce-upload",
      "content-type": "application/json"
    },
    body: JSON.stringify({
    title: `新提交：${item.title}`,
    body,
    labels: ["upload"]
    })
  });
  return res.ok;
}

/* ---------------- 站长（管理页） ---------------- */

const ADMIN_COOKIE = "ce_admin";
const AC = { a: 1 };

export async function signAdmin(secret) {
  const body = b64url(enc.encode(JSON.stringify({ a: 1, t: Date.now() })));
  const sig = await crypto.subtle.sign("HMAC", await key(secret), enc.encode(body));
  return body + "." + b64url(sig);
}

export async function readAdmin(request) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) return false;
  const raw = cookie(request, ADMIN_COOKIE);
  if (!raw) return false;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return false;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(secret), unb64url(sig), enc.encode(body));
    if (!ok) return false;
    const data = JSON.parse(new TextDecoder().decode(unb64url(body)));
    return data.a === AC.a && typeof data.t === "number" && Date.now() - data.t < 30 * 864e5;
  } catch {
    return false;
  }
}

export function adminCookie(value, maxAge) {
  return `${ADMIN_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export async function deleteFile(p) {
  const res = await gh("GET", `/contents/${p}?ref=${BRANCH}`);
  if (res.status === 404) return true;
  if (!res.ok) return false;
  const meta = await res.json();
  const del = await gh("DELETE", `/contents/${p}`, { message: `delete: ${p}`, sha: meta.sha, branch: BRANCH });
  return del.ok;
}

export async function listDir(p) {
  const res = await gh("GET", `/contents/${p}?ref=${BRANCH}`);
  if (!res.ok) return [];
  const arr = await res.json();
  return Array.isArray(arr) ? arr.map((f) => f.name) : [];
}

export async function writeManifest(data, sha) {
  return putFile(
    "uploads/index.json",
    Buffer.from(JSON.stringify(data, null, 1) + "\n", "utf8").toString("base64"),
    "chore: 更新上传清单",
    sha
  );
}

/* ---------------- 作品（v2：一个作品多个文件 + 封面） ---------------- */

export const MAX_FILES = 4;

// 老条目是「一个文件」：url/kind/ext/size；新条目是 files[] + cover。读的时候统一成新的形状。
export function normalizeItem(it) {
  if (!it || typeof it !== "object") return it;
  if (!Array.isArray(it.files)) {
    it.files = it.url
      ? [{ url: it.url, name: it.file || "", ext: it.ext || "", kind: it.kind || "", size: it.size || 0 }]
      : [];
  }
  if (it.cover === undefined) it.cover = it.kind === "image" ? it.url || null : null;
  if (it.hidden === undefined) it.hidden = false;
  return it;
}

export function isImageFile(f) {
  return !!f && (f.kind === "image" || /^(jpg|jpeg|png|webp|gif|heic)$/i.test(f.ext || ""));
}

// 读-改-写清单，带重试：两个人同时交东西时，后写的会重读再改，不会互相覆盖。
export async function mutateManifest(mutator, message) {
  for (let i = 0; i < 4; i++) {
    const { data, sha } = await readJson("uploads/index.json");
    if (!Array.isArray(data.items)) data.items = [];
    data.items = data.items.map(normalizeItem);
    const out = mutator(data.items);
    if (!out || out.ok === false) return { ok: false, reason: (out && out.reason) || "改不了" };
    const body = Buffer.from(JSON.stringify(data, null, 1) + "\n", "utf8").toString("base64");
    if (await putFile("uploads/index.json", body, message, sha)) return { ok: true, value: out.value };
    await new Promise((r) => setTimeout(r, 400));
  }
  return { ok: false, reason: "清单写不进去，稍后再试" };
}

// 一次请求里判断身份：组员（cookie）或站长（admin cookie）
export async function whoIs(request) {
  const s = await readSession(request);
  if (s) return { name: s.name, admin: false };
  const admin = await readAdmin(request);
  if (admin) return { name: "站长", admin: true };
  return null;
}

