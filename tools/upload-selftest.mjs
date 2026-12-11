#!/usr/bin/env node
// 上传通道自测：先把「不登录也能查」的路由和跨域打一遍，再用可选的邀请码走一次真登录。
// 用法：
//   node tools/upload-selftest.mjs                    # 只跑公开检查
//   CE_UPLOAD_CODE=A7F2-9K3Q node tools/upload-selftest.mjs   # 顺带验证登录 / 清单 / 退出
//   node tools/upload-selftest.mjs --json             # 给 CI 用
//
// 它只读不写：不会真的传文件，不会改清单。
const BASE = process.env.CE_UPLOAD_BASE || "https://cultivated-upload.netlify.app";
const SITE = process.env.CE_SITE_ORIGIN || "https://poly-asj.github.io";
const CODE = process.env.CE_UPLOAD_CODE || "";
const JSON_OUT = process.argv.includes("--json");

const results = [];
const add = (name, pass, detail) => results.push({ name, pass, detail: detail || "" });

async function req(path, opts = {}) {
  const res = await fetch(BASE + path, { redirect: "manual", ...opts });
  let body = "";
  try { body = await res.text(); } catch {}
  return { status: res.status, headers: res.headers, body };
}

async function main() {
  // 1. 首页能打开，而且是提交页不是错误页
  try {
    const r = await req("/");
    add("上传首页 200", r.status === 200, "HTTP " + r.status);
    add("首页是提交入口", /提交入口|交一份东西/.test(r.body), r.body ? "页面内容已检查" : "空响应");
  } catch (e) {
    add("上传首页可访问", false, e.message);
  }

  // 2. 未登录要拒绝，而且要说人话
  const me = await req("/api/me");
  add("/api/me 未登录返回 401", me.status === 401, "HTTP " + me.status);
  add("/api/me 有中文错误", /未登录/.test(me.body), me.body.slice(0, 40));

  // 3. 登录缺参数 / 错码
  const empty = await req("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  add("登录缺码返回 400", empty.status === 400, "HTTP " + empty.status);
  const wrong = await req("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: "ZZZZ-ZZZZ" }) });
  add("错误邀请码返回 401", wrong.status === 401, "HTTP " + wrong.status);

  // 4. 未登录不能上传
  const up = await req("/api/upload", { method: "POST" });
  add("未登录上传被拒", up.status === 401, "HTTP " + up.status);

  // 5. 管理页要口令
  const adm = await req("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  add("管理页缺少口令被拒", adm.status === 400 || adm.status === 401, "HTTP " + adm.status);

  // 5b. 我的作品 / 改作品：未登录要拒绝
  const mineList = await req("/api/mine");
  add("/api/mine 未登录返回 401", mineList.status === 401, "HTTP " + mineList.status);
  const workEdit = await req("/api/work", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  add("/api/work 未登录返回 401", workEdit.status === 401, "HTTP " + workEdit.status);

  // 6. 反馈接口只对线上站点放开跨域（改名后最容易断的一条）
  const pre = await req("/api/feedback", { method: "OPTIONS", headers: { origin: SITE } });
  add("反馈预检放行线上站点", pre.headers.get("access-control-allow-origin") === SITE, "ACAO=" + (pre.headers.get("access-control-allow-origin") || "无"));
  const evil = await req("/api/feedback", { method: "OPTIONS", headers: { origin: "https://evil.example" } });
  add("反馈预检拒绝外来站点", !evil.headers.get("access-control-allow-origin"), "ACAO=" + (evil.headers.get("access-control-allow-origin") || "无"));

  // 7. 可选：拿真邀请码走一遍登录 → 清单 → 退出
  if (CODE) {
    const login = await req("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: CODE }) });
    const cookie = (login.headers.get("set-cookie") || "").split(";")[0];
    add("真邀请码能登录", login.status === 200 && !!cookie, "HTTP " + login.status);
    if (cookie) {
      const mine = await req("/api/me", { headers: { cookie } });
      add("登录后 /api/me 能认人", mine.status === 200, "HTTP " + mine.status);
      const list = await req("/api/list", { headers: { cookie } });
      add("能读到自己的清单", list.status === 200, "HTTP " + list.status);
      const out = await req("/api/logout", { method: "POST", headers: { cookie } });
      add("能正常退出", out.status === 200 || out.status === 204, "HTTP " + out.status);
    }
  } else {
    add("真登录（跳过：没设 CE_UPLOAD_CODE）", true, "可选");
  }

  const failed = results.filter((r) => !r.pass);
  if (JSON_OUT) {
    console.log(JSON.stringify({ base: BASE, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
  } else {
    for (const r of results) console.log((r.pass ? "✓ " : "✗ ") + r.name + (r.detail ? "  — " + r.detail : ""));
    console.log("");
    console.log(failed.length ? "通道有问题：" + failed.length + " 项没过" : "通道正常：" + results.length + " 项全过");
  }
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error("自测跑不起来：" + (e && e.message ? e.message : e));
  process.exit(2);
});
