import {
  deleteFile, json, listDir, readAdmin, readJson, writeManifest
} from "./_lib/session.mjs";

export const config = { path: "/api/admin/act", method: "POST" };

export default async (req) => {
  if (!(await readAdmin(req))) return json({ error: "未登录" }, 401);
  let body = {};
  try { body = await req.json(); } catch {}
  const { id, action } = body;
  if (!id || !["hide", "unhide", "delete"].includes(action)) {
    return json({ error: "参数不对" }, 400);
  }

  const { data, sha } = await readJson("uploads/index.json");
  const items = Array.isArray(data.items) ? data.items : [];
  const item = items.find((it) => it.id === id);
  if (!item) return json({ error: "没这条" }, 404);

  if (action === "delete") {
    // 一个作品可能有多个文件：全删，别留孤儿文件在仓库里
    const urls = new Set();
    if (Array.isArray(item.files)) for (const f of item.files) if (f && f.url) urls.add(f.url);
    if (item.url) urls.add(item.url);
    if (!urls.size && !Array.isArray(item.files)) urls.add(item.url);
    for (const u of urls) if (u) await deleteFile(u);
    const dir = `files/preview/up/${id}`;
    for (const f of await listDir(dir)) await deleteFile(`${dir}/${f}`);
    data.items = items.filter((it) => it.id !== id);
  } else {
    item.hidden = action === "hide";
  }

  const ok = await writeManifest(data, sha);
  return ok ? json({ ok: true, action, id }) : json({ error: "写清单失败" }, 502);
};
