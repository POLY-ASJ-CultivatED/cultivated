// 会话并发锁。
//
// 背景：两个会话共用一个工作目录时真的会互相踩——deploy 之间抢部署树和 git 索引，
// 改号命令和手工编辑 CHANGELOG 撞车（2026-12-03 真实发生过：两条一模一样的 v206）。
// 所有会「读-改-写」仓库级文件的命令都走这把锁；锁文件里记 PID 和时间，
// 进程没了或锁太老（2 小时）就允许接管，免得一次崩溃把仓库锁死。
import fs from "node:fs";
import path from "node:path";

export const LOCK_FILE = (toolsDir) => path.join(toolsDir, ".deploy.lock");
const MAX_AGE_MS = 2 * 60 * 60 * 1000;

export function lockStatus(toolsDir) {
  const file = LOCK_FILE(toolsDir);
  if (!fs.existsSync(file)) return null;
  let raw = "";
  try {
    raw = fs.readFileSync(file, "utf8").trim();
  } catch {
    return null;
  }
  const [pidRaw, atRaw] = raw.split(/\s+/);
  const pid = Number(pidRaw) || 0;
  const at = Number(atRaw) || 0;
  let alive = false;
  try {
    if (pid > 0) {
      process.kill(pid, 0);
      alive = true;
    }
  } catch (e) {
    // EPERM 是「进程在、但我们没权限发信号」，不能当成已死，否则会误接管别人的锁。
    alive = e.code === "EPERM";
  }
  return { file, pid, at, ageMs: at ? Date.now() - at : 0, alive, raw };
}

// 拿到锁返回 { ok: true }；被别的活进程占着返回 { ok: false, message }
export function acquireLock(toolsDir, label = "deploy") {
  const cur = lockStatus(toolsDir);
  if (cur && cur.alive && cur.pid !== process.pid) {
    if (cur.ageMs < MAX_AGE_MS) {
      return {
        ok: false,
        message:
          "另一个" + label + "正在跑（PID " + cur.pid + "，已 " + Math.round(cur.ageMs / 60000) +
          " 分钟）：等它结束，或确认它已经没了再删掉 " + cur.file,
      };
    }
  }
  if (cur && !cur.alive) console.log("… 接管过期锁（PID " + cur.pid + " 已不在）");
  try {
    fs.writeFileSync(LOCK_FILE(toolsDir), process.pid + " " + Date.now());
  } catch (e) {
    return { ok: false, message: "锁文件写不进去：" + e.message };
  }
  return { ok: true };
}

export function releaseLock(toolsDir) {
  try {
    const file = LOCK_FILE(toolsDir);
    if (!fs.existsSync(file)) return;
    const pid = Number(fs.readFileSync(file, "utf8").trim().split(/\s+/)[0]);
    if (pid === process.pid) fs.rmSync(file, { force: true });
  } catch {
    /* 锁清不掉不影响结果 */
  }
}
