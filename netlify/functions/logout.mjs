import { sessionCookie } from "./_lib/session.mjs";

export const config = { path: "/api/logout", method: "POST" };

export default async () =>
  new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "content-type": "application/json", "set-cookie": sessionCookie("", 0) }
  });
