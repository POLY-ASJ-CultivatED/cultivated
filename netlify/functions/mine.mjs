import { json, normalizeItem, readJson, readSession } from "./_lib/session.mjs";

export const config = { path: "/api/mine" };

// 我交过的东西：组员在上传页里看得到自己的全部提交（含隐藏的）。
export default async (req) => {
  const s = await readSession(req);
  if (!s) return json({ error: "未登录" }, 401);
  try {
    const { data } = await readJson("uploads/index.json");
    const items = (data.items || [])
      .map(normalizeItem)
      .filter((it) => it.uploader === s.name);
    return json({ items });
  } catch (e) {
    console.error("mine: 读清单失败", e && e.message);
    return json({ error: "清单读不出来，稍后再试" }, 502);
  }
};
