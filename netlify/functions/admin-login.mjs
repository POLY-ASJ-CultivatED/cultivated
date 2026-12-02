import { adminCookie, json, signAdmin } from "./_lib/session.mjs";

export const config = { path: "/api/admin/login", method: "POST" };

export default async (req) => {
  let body = {};
  try { body = await req.json(); } catch {}
  const code = String(body.code || "").trim();
  const real = process.env.ADMIN_CODE || "";
  if (!real) return json({ error: "还没设管理员口令" }, 500);
  if (!code || code !== real) {
    await new Promise((r) => setTimeout(r, 700));
    return json({ error: "口令不对" }, 401);
  }
  const token = await signAdmin(process.env.SESSION_SECRET);
  return json({ ok: true }, 200, { "set-cookie": adminCookie(token, 30 * 86400) });
};
