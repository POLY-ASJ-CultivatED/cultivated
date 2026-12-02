import { json, readSession } from "./_lib/session.mjs";

export const config = { path: "/api/me" };

export default async (req) => {
  const s = await readSession(req);
  return s ? json({ name: s.name }) : json({ error: "未登录" }, 401);
};
