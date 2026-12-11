import {
  deleteFile,
  isImageFile,
  json,
  members,
  mutateManifest,
  whoIs
} from "./_lib/session.mjs";

export const config = { path: "/api/work", method: "POST" };

const bad = (msg, status = 400) => json({ error: msg }, status);

// 改自己交的作品：标题、描述、联合作者、封面、隐藏、删掉某个文件。
// 站长也能改（管理页复用同一个接口）。
export default async (req) => {
  const who = await whoIs(req);
  if (!who) return bad("登录过期了", 401);

  let body = {};
  try {
    body = await req.json();
  } catch {}
  const id = String(body.id || "").trim();
  if (!id) return bad("缺作品 id");

  let removedBlob = null;
  let failStatus = 400;

  const out = await mutateManifest((list) => {
    const it = list.find((x) => x.id === id);
    if (!it) return { ok: false, reason: "找不到这个作品" };
    if (!who.admin && it.uploader !== who.name) {
      failStatus = 403;
      return { ok: false, reason: "这不是你交的" };
    }

    if (typeof body.title === "string") {
      const title = body.title.trim().slice(0, 80);
      if (!title) return { ok: false, reason: "标题不能空" };
      it.title = title;
    }
    if (typeof body.desc === "string") it.desc = body.desc.trim().slice(0, 300);
    if (typeof body.hidden === "boolean") it.hidden = body.hidden;

    if (Array.isArray(body.coAuthors)) {
      const roster = Object.values(members());
      const names = body.coAuthors
        .map((n) => String(n).trim())
        .filter(Boolean)
        .filter((n) => n !== it.uploader)
        .filter((n, i, all) => all.indexOf(n) === i)
        .slice(0, 3);
      const unknown = names.find((n) => roster.indexOf(n) < 0);
      if (unknown) return { ok: false, reason: "联作者不在名单里：" + unknown };
      it.coAuthors = names;
      it.by = [it.uploader].concat(names).join(" + ");
    }

    if (typeof body.cover === "string") {
      const cover = body.cover.trim();
      if (cover && !it.files.some((f) => f.url === cover)) {
        return { ok: false, reason: "封面必须是这个作品里的文件" };
      }
      it.cover = cover || null;
    }

    if (body.removeFile) {
      const url = String(body.removeFile);
      const at = it.files.findIndex((f) => f.url === url);
      if (at < 0) return { ok: false, reason: "这个文件不在作品里" };
      if (it.files.length <= 1) return { ok: false, reason: "至少留一个文件；整个不要了请用隐藏" };
      it.files.splice(at, 1);
      if (it.cover === url) {
        const img = it.files.find(isImageFile);
        it.cover = img ? img.url : null;
      }
      removedBlob = url;
      const first = it.files[0];
      it.url = first.url;
      it.file = first.url.split("/").pop();
      it.kind = first.kind;
      it.ext = first.ext;
      it.size = first.size;
    }

    return { ok: true, value: it };
  }, "edit: " + id);

  if (!out.ok) {
    const writeFailed = out.reason && out.reason.indexOf("清单写不进去") >= 0;
    return bad(out.reason || "改不了", writeFailed ? 409 : failStatus);
  }
  if (removedBlob) await deleteFile(removedBlob);
  return json({ ok: true, item: out.value });
};
