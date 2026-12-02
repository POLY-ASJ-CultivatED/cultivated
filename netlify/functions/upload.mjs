import {
  LIMITS,
  notify,
  appendManifest,
  getFileSha,
  json,
  members,
  putFile,
  readSession
} from "./_lib/session.mjs";

export const config = { path: "/api/upload", method: "POST" };

const ALLOWED = {
  jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", heic: "image",
  pdf: "pdf", mp4: "video", webm: "video", mov: "video",
  pptx: "deck", docx: "doc", xlsx: "sheet", key: "slides", zip: "archive"
};

export default async (req) => {
  const s = await readSession(req);
  if (!s) return json({ error: "登录过期了" }, 401);

  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > LIMITS.max + 512 * 1024) {
    return json({ error: "文件太大（上限 6MB），先发给 Shawn 让他放进站里" }, 413);
  }

  let form;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "文件太大或者没传上来，试试压小一点" }, 413);
  }

  const file = form.get("file");
  const title = String(form.get("title") || "").trim();
  const desc = String(form.get("desc") || "").trim();
  const roster = Object.values(members());
  const coAuthors = String(form.get("coAuthors") || "")
    .split(/[,，+]+/)
    .map(function (name) { return name.trim(); })
    .filter(Boolean)
    .filter(function (name, i, all) { return name !== s.name && all.indexOf(name) === i; })
    .slice(0, 3);
  const unknown = coAuthors.find(function (name) { return roster.indexOf(name) < 0; });
  if (unknown) return json({ error: "联作者不在组员名单里：" + unknown }, 400);
  if (!(file instanceof File)) return json({ error: "没收到文件" }, 400);
  if (!title) return json({ error: "标题要填" }, 400);

  const name = (file.name || "upload").toLowerCase();
  const ext = (name.split(".").pop() || "").replace(/[^a-z0-9]/g, "");
  const kind = ALLOWED[ext];
  if (!kind) return json({ error: `不支持 .${ext || "?"} 这种格式` }, 400);
  if (file.size > LIMITS.max) {
    return json({ error: "文件超过 6MB，先发给 Shawn 让他放进站里" }, 413);
  }

  const id = `${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 10)}`;
  const path = `uploads/raw/${id}.${ext}`;
  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");

  const sha = await getFileSha(path);
  const written = await putFile(path, base64, `upload: ${title} (${s.name})`, sha);
  if (!written) return json({ error: "存仓库失败，稍后再试" }, 502);

  const item = {
    id,
    title: title.slice(0, 80),
    desc: desc.slice(0, 300),
    kind,
    ext,
    size: file.size,
    by: [s.name].concat(coAuthors).join(" + "),
    uploader: s.name,
    coAuthors: coAuthors,
    at: new Date().toISOString(),
    file: `${id}.${ext}`,
    storage: "repo",
    url: path
  };

  const listed = await appendManifest(item);
  await notify(item).catch(() => {});          // 通知失败不能影响上传
  return json({ ok: true, item, listed });
};
