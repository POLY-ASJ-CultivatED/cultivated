/**
 * CultivatED 上传通道 · Cloudflare Worker
 *
 * 接口只有四个：
 *   POST /api/login   邀请码换一张签名凭证（HttpOnly Cookie，90 天）
 *   GET  /api/me      我是谁（未登录返回 401）
 *   POST /api/upload  交文件（多部分表单）
 *   GET  /f/<id>      取文件（R2 里的大文件，比如视频）
 *   其余路径 → public/index.html（上传页）
 *
 * 设计取舍：
 * - 没有域名，所以不依赖 Cloudflare Access；登录自己签，密钥只在 Worker 里。
 * - 小文件（图片/PDF/PPTX）直接提交进 GitHub 仓库，网站同源可读，也能走 CI 转换。
 * - 大文件（视频）进 R2，用 /f/<id> 提供，避免仓库被撑爆。
 */
const COOKIE = "ce_sess";
const MAX_SMALL = 24 * 1024 * 1024;   // 单文件上限（仓库路径）
const ALLOWED = {
  jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", heic: "image",
  pdf: "pdf",
  mp4: "video", webm: "video", mov: "video",
  pptx: "deck", docx: "doc", xlsx: "sheet", key: "slides", zip: "archive"
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api/login" && request.method === "POST") return await login(request, env);
      if (url.pathname === "/api/logout" && request.method === "POST") return logout();
      if (url.pathname === "/api/me") return await me(request, env);
      if (url.pathname === "/api/upload" && request.method === "POST") return await upload(request, env);
      if (url.pathname.startsWith("/f/")) return await serveFile(url, env);
      // 静态资源交给 assets
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response("not found", { status: 404 });
    } catch (err) {
      return json({ error: String(err && err.message || err) }, 500);
    }
  }
};

/* ---------------- 基础工具 ---------------- */

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}

function parseCookies(header) {
  const out = {};
  (header || "").split(";").forEach((part) => {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" }[c]));
}

function b64url(str) {
  const bytes = new TextEncoder().encode(str);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64url(txt) {
  const b = atob(txt.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(b, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function readSession(request, env) {
  const raw = parseCookies(request.headers.get("cookie"))[COOKIE];
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expect = await hmac(env.SESSION_SECRET, payload);
  if (expect !== sig) return null;
  try {
    const data = JSON.parse(unb64url(payload));
    if (data.exp && data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

/* ---------------- 登录 ---------------- */

async function login(request, env) {
  let code = "";
  const ct = request.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    code = (await request.json()).code || "";
  } else {
    code = (await request.formData()).get("code") || "";
  }
  code = String(code).trim().toUpperCase();
  const members = JSON.parse(env.MEMBERS || "{}");     // { "邀请码": "名字" }
  const name = members[code];
  if (!name) {
    await new Promise((r) => setTimeout(r, 350));       // 稍微拖慢暴力猜码
    return json({ error: "邀请码不对" }, 401);
  }
  const payload = b64url(JSON.stringify({ name, exp: Date.now() + 90 * 864e5 }));
  const sig = await hmac(env.SESSION_SECRET, payload);
  const cookie = [
    `${COOKIE}=${encodeURIComponent(payload + "." + sig)}`,
    "Path=/", "HttpOnly", "Secure", "SameSite=Lax", `Max-Age=${90 * 86400}`
  ].join("; ");
  return json({ ok: true, name }, 200, { "set-cookie": cookie });
}

function logout() {
  return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
}

async function me(request, env) {
  const s = await readSession(request, env);
  if (!s) return json({ error: "未登录" }, 401);
  return json({ name: s.name });
}

/* ---------------- 上传 ---------------- */

async function upload(request, env) {
  const session = await readSession(request, env);
  if (!session) return json({ error: "未登录" }, 401);

  const form = await request.formData();
  const file = form.get("file");
  if (!file || typeof file === "string") return json({ error: "没有收到文件" }, 400);

  const title = String(form.get("title") || "").trim();
  if (!title) return json({ error: "请填标题" }, 400);

  const name = String(file.name || "file");
  const ext = (name.split(".").pop() || "").toLowerCase();
  const kind = ALLOWED[ext];
  if (!kind) return json({ error: `不支持 .${ext} 这种格式` }, 400);

  const size = file.size;
  if (size > MAX_SMALL) {
    return json({ error: "文件超过 24MB，直接发给 Shawn 让他放进站里" }, 413);
  }

  const id = newId();
  const id2 = `${id}.${ext}`;
  const item = {
    id,
    title: title.slice(0, 120),
    desc: String(form.get("desc") || "").trim().slice(0, 400),
    kind,
    ext,
    size,
    by: session.name,
    at: new Date().toISOString(),
    file: id2
  };

  // 文件统一进仓库：网站同源可读，也能让 CI 做转换
  const buf = new Uint8Array(await file.arrayBuffer());
  item.storage = "repo";
  item.url = `uploads/raw/${id2}`;
  const ok = await commitFile(env, `uploads/raw/${id2}`, buf, `upload: ${item.title} (${session.name})`);
  if (!ok) {
    if (!env.GITHUB_TOKEN) {
      item.storage = "dev";                   // 本地开发：不写仓库，只回执
      return json({ ok: true, item });
    }
    return json({ error: "写入仓库失败（检查 GITHUB_TOKEN）" }, 502);
  }

  if (env.GITHUB_TOKEN) await appendManifest(env, item);
  return json({ ok: true, item });
}

function newId() {
  const t = Date.now().toString(36);
  const r = crypto.getRandomValues(new Uint8Array(4));
  return t + "-" + [...r].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* ---------------- GitHub 提交 ---------------- */

async function gh(env, path, init = {}) {
  const res = await fetch(`https://api.github.com/repos/${env.REPO}/contents/${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "user-agent": "cultivated-worker",
      ...(init.headers || {})
    }
  });
  return res;
}

function toBase64(buf) {
  let s = "";
  const bytes = new Uint8Array(buf);
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    s += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(s);
}

async function commitFile(env, path, bytes, message) {
  if (!env.GITHUB_TOKEN) return false;                 // 本地开发模式：不写仓库
  const current = await gh(env, path);
  const body = {
    message,
    content: toBase64(bytes),
    branch: env.BRANCH || "main"
  };
  if (current.status === 200) body.sha = (await current.json()).sha;
  const res = await gh(env, path, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  return res.status === 200 || res.status === 201;
}

async function readManifest(env) {
  if (!env.GITHUB_TOKEN) return { items: [] };
  const res = await gh(env, "uploads/index.json");
  if (res.status !== 200) return { items: [] };
  const data = await res.json();
  try {
    return JSON.parse(atob(data.content.replace(/\n/g, "")));
  } catch {
    return { items: [] };
  }
}

async function appendManifest(env, item) {
  const manifest = await readManifest(env);
  manifest.items = [item, ...(manifest.items || [])].slice(0, 500);
  const bytes = new TextEncoder().encode(JSON.stringify(manifest, null, 2) + "\n");
  await commitFile(env, "uploads/index.json", bytes, `upload index: ${item.title}`);
}

/* ---------------- 文件 ---------------- */

async function serveFile(url, env) {
  if (!env.UPLOADS) return new Response("not found", { status: 404 });   // 没开 R2 时全部走仓库直链
  const key = "uploads/" + url.pathname.slice(3);
  const obj = await env.UPLOADS.get(key);
  if (!obj) return new Response("not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "content-type": obj.httpMetadata?.contentType || "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
      "content-length": String(obj.size)
    }
  });
}
