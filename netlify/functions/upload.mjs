import {
  LIMITS,
  MAX_FILES,
  appendManifest,
  deleteFile,
  getFileSha,
  isImageFile,
  json,
  members,
  mutateManifest,
  normalizeItem,
  notify,
  putFile,
  readJson,
  readSession
} from "./_lib/session.mjs";

export const config = { path: "/api/upload", method: "POST" };

const MB = Math.round(LIMITS.max / 1024 / 1024);

const ALLOWED = {
  jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", heic: "image",
  pdf: "pdf", mp4: "video", webm: "video", mov: "video",
  pptx: "deck", docx: "doc", xlsx: "sheet", key: "slides", zip: "archive"
};

const bad = (msg, status = 400) => json({ error: msg }, status);

function extOf(name) {
  return String(name || "upload").toLowerCase().split(".").pop().replace(/[^a-z0-9]/g, "");
}

function uid() {
  return Date.now().toString(36) + "-" + Math.random().toString(16).slice(2, 10);
}

function cleanCoAuthors(raw, self) {
  const roster = Object.values(members());
  const list = String(raw || "")
    .split(/[,，+]+/)
    .map((n) => n.trim())
    .filter(Boolean)
    .filter((n) => n !== self)
    .filter((n, i, all) => all.indexOf(n) === i)
    .slice(0, 3);
  const unknown = list.find((n) => roster.indexOf(n) < 0);
  return { list, unknown };
}

export default async (req) => {
  const s = await readSession(req);
  if (!s) return bad("登录过期了", 401);

  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > LIMITS.max + 512 * 1024) {
    return bad("文件太大（上限 " + MB + "MB），视频这类大文件直接发 Shawn", 413);
  }

  let form;
  try {
    form = await req.formData();
  } catch {
    return bad("文件太大或者没传上来，试试压小一点", 413);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return bad("没收到文件");
  if (file.size > LIMITS.max) return bad("文件超过 " + MB + "MB，先发给 Shawn 让他放进站里", 413);

  const ext = extOf(file.name);
  const kind = ALLOWED[ext];
  if (!kind) return bad("不支持 ." + (ext || "?") + " 这种格式");

  const workId = String(form.get("workId") || "").trim();
  const role = String(form.get("role") || "file") === "cover" ? "cover" : "file";
  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");

  if (workId) return appendToWork({ s, workId, role, ext, kind, size: file.size, base64, name: file.name || "" });

  /* ---------- 新建一个作品 ---------- */
  const title = String(form.get("title") || "").trim();
  if (!title) return bad("标题要填");
  const desc = String(form.get("desc") || "").trim();
  const { list: coAuthors, unknown } = cleanCoAuthors(form.get("coAuthors"), s.name);
  if (unknown) return bad("联作者不在组员名单里：" + unknown);

  const id = uid();
  const url = "uploads/raw/" + id + "." + ext;
  const written = await putFile(url, base64, "upload: " + title + " (" + s.name + ")", await getFileSha(url));
  if (!written) return bad("存仓库失败，稍后再试；一直失败就把文件发给 Shawn", 502);

  const item = {
    id,
    title: title.slice(0, 80),
    desc: desc.slice(0, 300),
    kind,
    ext,
    size: file.size,
    by: [s.name].concat(coAuthors).join(" + "),
    uploader: s.name,
    coAuthors,
    at: new Date().toISOString(),
    file: id + "." + ext,
    storage: "repo",
    url,
    files: [{ url, name: file.name || "", ext, kind, size: file.size }],
    cover: kind === "image" ? url : null,
    hidden: false
  };

  const listed = await appendManifest(item);
  if (!listed) console.error("upload: 清单没写进去", item.id, item.title);
  await notify(item).catch(() => {});
  return json({
    ok: true,
    item,
    listed,
    warning: listed ? undefined : "文件存下了，但没进成果库清单，找 Shawn 补一下"
  });
};

/* ---------- 往已有作品里加文件 / 换封面 ---------- */
async function appendToWork({ s, workId, role, ext, kind, size, base64, name }) {
  const { data } = await readJson("uploads/index.json");
  const items = (data.items || []).map(normalizeItem);
  const it = items.find((x) => x.id === workId);
  if (!it) return json({ error: "找不到这个作品" }, 404);
  if (it.uploader !== s.name) return json({ error: "这不是你交的" }, 403);
  if (role === "cover" && !isImageFile({ kind, ext })) return json({ error: "封面只能是图片" }, 400);
  if (role === "file" && it.files.length >= MAX_FILES) {
    return json({ error: "一个作品最多 " + MAX_FILES + " 个文件，要换先把旧的删掉" }, 400);
  }

  const url = "uploads/raw/" + workId + "-" + (role === "cover" ? "cover" : it.files.length + 1) + "." + ext;
  const written = await putFile(url, base64, "upload: " + it.title + " (" + s.name + ")", await getFileSha(url));
  if (!written) return json({ error: "存仓库失败，稍后再试" }, 502);

  const oldCover = it.cover;
  const out = await mutateManifest((list) => {
    const cur = list.find((x) => x.id === workId);
    if (!cur) return { ok: false, reason: "这个作品不见了" };
    if (role === "cover") {
      cur.cover = url;
    } else {
      if (cur.files.length >= MAX_FILES) return { ok: false, reason: "文件数超了" };
      cur.files.push({ url, name, ext, kind, size });
      if (!cur.cover && isImageFile({ kind, ext })) cur.cover = url;
    }
    const first = cur.files[0];
    if (first) {
      cur.url = first.url;
      cur.file = first.url.split("/").pop();
      cur.kind = first.kind;
      cur.ext = first.ext;
      cur.size = first.size;
    }
    return { ok: true, value: cur };
  }, "upload: " + it.title + " (+" + (role === "cover" ? "封面" : "文件") + ")");

  if (!out.ok) {
    await deleteFile(url);
    return json({ error: out.reason || "没存进去" }, 409);
  }
  if (role === "cover" && oldCover && oldCover !== url) await deleteFile(oldCover);
  return json({ ok: true, item: out.value, listed: true });
}
