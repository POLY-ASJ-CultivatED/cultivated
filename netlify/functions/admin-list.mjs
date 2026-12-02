import { json, readAdmin, readJson } from "./_lib/session.mjs";
import { listFeedback } from "./_lib/feedback.mjs";

export const config = { path: "/api/admin/list" };

export default async (req) => {
  if (!(await readAdmin(req))) return json({ error: "未登录" }, 401);
  const [{ data }, feedback] = await Promise.all([
    readJson("uploads/index.json"),
    listFeedback().catch(() => [])
  ]);
  return json({
    items: (data.items || []).map((it) => ({
      id: it.id, title: it.title, kind: it.kind, by: it.by, at: it.at,
      size: it.size, hidden: !!it.hidden, url: it.url,
      hasPreview: !!(it.preview && it.preview.src)
    })),
    feedback: feedback.map((it) => ({
      id: it.id, name: it.name, contact: it.contact, message: it.message,
      source: it.source, lang: it.lang, createdAt: it.createdAt,
      expiresAt: it.expiresAt, issueUrl: it.issueUrl, issueNumber: it.issueNumber
    }))
  });
};
