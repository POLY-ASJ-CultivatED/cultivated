/**
 * 发布：提交、推送、被远端确认。
 *
 * 只通过注入的 git / pause / 日志跟外界打交道：
 * 真环境由 ce.mjs 塞真 git，测试塞一个假的 git，就能把「推送被拒 → 对齐 → 重推」
 * 「4 次都失败」「远端迟迟没收到」这些分支全跑一遍，不用真联网。
 *
 * git 适配器的契约：git(args) -> { status, stdout, stderr }
 *   status 为 0 表示成功，不抛异常。
 */

export function publish(message, deps) {
  const {
    git,
    pause,
    fail,
    ok = () => {},
    log = () => {},
    onConflict = () => {},
    remote = "origin",
    branch = "main",
    maxAttempts = 4
  } = deps;

  git(["add", "-A"]);
  const dirty = String(git(["status", "--porcelain"]).stdout || "").trim();
  if (!dirty) {
    ok("没有改动需要提交");
    return { pushed: false, skipped: true, head: null };
  }

  const commit = git(["commit", "-q", "-m", message]);
  if (commit.status !== 0) {
    fail("提交失败（pre-commit 检查没过）：\n" + (commit.stdout || "") + (commit.stderr || ""));
  }

  let pushed = false;
  for (let i = 1; i <= maxAttempts; i++) {
    const r = git(["push", remote, branch]);
    if (r.status === 0) {
      pushed = true;
      break;
    }
    // 被远端拒绝（另一个会话/电脑端推过）时先对齐再推，别当成网络问题死等
    const msg = String((r.stderr || "") + (r.stdout || ""));
    if (/non-fast-forward|rejected|fetch first|behind/i.test(msg)) {
      // 部署仓库是「从源目录生成的产物」：和远端分叉时不合并，直接对齐远端再重建。
      // 以前这里做 rebase，一旦两个会话同时发版就必然冲突，人还得手动救火。
      log("… 远端有新提交：产物不合并，按远端重建后再推（第 " + i + " 次）");
      git(["fetch", remote]);
      if (typeof deps.rebuild !== "function") {
        onConflict();
        fail("远端与本地冲突：部署仓库是生成物，应该重建而不是 merge，但这次没有拿到重建回调");
      }
      try {
        deps.rebuild();
      } catch (e) {
        onConflict();
        fail("按远端重建失败（产物没有推上去）：" + (e && e.message ? e.message : e));
      }
      continue;
    }
    log("… 推送第 " + i + " 次失败，8 秒后重试");
    pause(8000);
  }
  if (!pushed) fail("推送失败：" + maxAttempts + " 次都没成功（若提示 conflict，说明远端有冲突提交）");

  // 退出码 0 不等于真的上去了：再问一次远端到底有没有这个提交
  const head = String(git(["rev-parse", "HEAD"]).stdout || "").trim();
  for (let i = 1; i <= 3; i++) {
    const remoteHead = String(git(["ls-remote", remote, "refs/heads/" + branch]).stdout || "")
      .trim()
      .split(/\s+/)[0];
    if (remoteHead === head) {
      ok("已推送并被远端确认（" + head.slice(0, 7) + "）");
      return { pushed: true, skipped: false, head };
    }
    log("… 远端还没看到这次提交，重推（" + i + "/3）");
    git(["push", remote, branch]);
    pause(10000);
  }
  fail("推送未被远端确认，别当成功");
}

// 冲突时把「远端多了什么、哪些文件打起来」打出来，别只丢一句「去手动处理」
export function printConflictDetail({ git, err = console.error, maxFiles = 20 }) {
  const q = (args) => String(git(args).stdout || "").trim();
  const conflicted = q(["diff", "--name-only", "--diff-filter=U"]);
  const remoteCommits = q(["log", "--oneline", "-10", "HEAD..origin/main"]);
  const remoteFiles = q(["diff", "--name-status", "HEAD...origin/main"]);
  const indent = (l) => "    " + l;
  err("✗ 冲突明细");
  err("  远端比本地多的提交：");
  err(remoteCommits ? remoteCommits.split("\n").map(indent).join("\n") : "    （读不到，可能正处在 rebase 中途）");
  err("  远端带来的文件改动（最多 " + maxFiles + " 条）：");
  err(remoteFiles ? remoteFiles.split("\n").slice(0, maxFiles).map(indent).join("\n") : "    （读不到）");
  err("  本次冲突文件：");
  err(conflicted ? conflicted.split("\n").map(indent).join("\n") : "    （git 没报冲突文件，更像对齐失败而不是内容冲突）");
}

/**
 * 等线上真的换成了这一版。
 * http 适配器契约：http(url) -> { status, body }
 */
export function waitLive(version, deps) {
  const {
    liveUrl,
    page = "",
    http,
    pause,
    ok = () => {},
    log = () => {},
    err = () => {},
    tries = 12,
    delayMs = 10000
  } = deps;

  const needle = version ? "?v=" + version : (String(page).match(/motion\.js[^"]*/) || [""])[0];
  for (let i = 1; i <= tries; i++) {
    // 带上 no-cache 和一次性查询串，免得 CDN 把旧页面喂回来
    const url = liveUrl + "/index.html?nocache=" + Date.now();
    const r = http(url);
    if (r.status === 0 && String(r.body || "").includes(needle)) {
      ok("线上已生效：" + liveUrl + "/?v=" + version);
      return true;
    }
    log("… 等 CDN（" + i + "/" + tries + "）");
    pause(delayMs);
  }
  err("✗ 线上 " + tries + " 次轮询仍未看到版本 " + version);
  return false;
}
