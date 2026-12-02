import { json, members, signSession, sessionCookie } from "./_lib/session.mjs";

export const config = { path: "/api/login", method: "POST" };

export default async (req) => {
  let body = {};
  try { body = await req.json(); } catch {}
  const code = String(body.code || "").trim().toUpperCase();
  if (!code) return json({ error: "先填邀请码" }, 400);

  const list = members();
  const name = list[code];
  if (!name) {
    await new Promise((r) => setTimeout(r, 700));   // 拖慢撞码
    return json({ error: "邀请码不对，或者这张已经作废了" }, 401);
  }

  const token = await signSession(name, process.env.SESSION_SECRET);
  return json({ ok: true, name }, 200, { "set-cookie": sessionCookie(token, 90 * 86400) });
};
