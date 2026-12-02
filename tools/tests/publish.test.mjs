import test from "node:test";
import assert from "node:assert/strict";
import { publish, waitLive } from "../lib/publish.mjs";

// 一个可以按命令排布的假 git：匹配到的第一条规则生效，没匹配上的当成功且无输出。
function stubGit(handlers) {
  const calls = [];
  const git = (args) => {
    calls.push(args.slice());
    const key = args.join(" ");
    for (const [re, fn] of handlers) {
      if (re.test(key)) {
        const r = fn(args, calls) || {};
        return { status: r.status ?? 0, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
      }
    }
    return { status: 0, stdout: "", stderr: "" };
  };
  git.calls = calls;
  return git;
}

const quiet = { ok: () => {}, log: () => {} };
const throwFail = (m) => {
  throw new Error(m);
};

test("没有改动时不提交也不推送", () => {
  const git = stubGit([[/^status --porcelain/, () => ({ stdout: "" })]]);
  const r = publish("msg", { git, pause: () => {}, fail: throwFail, ...quiet });
  assert.equal(r.pushed, false);
  assert.equal(r.skipped, true);
  assert.equal(
    git.calls.some((c) => c[0] === "commit" || c[0] === "push"),
    false
  );
});

test("正常提交推送，并被远端确认", () => {
  const git = stubGit([
    [/^status --porcelain/, () => ({ stdout: "M site/index.html" })],
    [/^rev-parse HEAD/, () => ({ stdout: "abc1234def\n" })],
    [/^ls-remote/, () => ({ stdout: "abc1234def\trefs/heads/main\n" })]
  ]);
  const messages = [];
  const r = publish("deploy v153", {
    git,
    pause: () => {},
    ok: (m) => messages.push(m),
    log: () => {},
    fail: throwFail
  });
  assert.equal(r.pushed, true);
  assert.equal(r.head, "abc1234def");
  assert.ok(git.calls.some((c) => c.join(" ") === "commit -q -m deploy v153"));
  assert.ok(messages.some((m) => m.includes("已推送并被远端确认")));
});

test("被远端拒绝时先 fetch，再按回调重建产物，然后重推（不 rebase）", () => {
  let pushTimes = 0;
  let rebuilt = 0;
  const git = stubGit([
    [/^status --porcelain/, () => ({ stdout: "M a.html" })],
    [/^push/, () =>
      ++pushTimes === 1
        ? { status: 1, stderr: "! [rejected] main -> main (non-fast-forward)" }
        : { status: 0 }],
    [/^rev-parse HEAD/, () => ({ stdout: "fff\n" })],
    [/^ls-remote/, () => ({ stdout: "fff\trefs/heads/main\n" })]
  ]);
  const r = publish("msg", { git, pause: () => {}, fail: throwFail, rebuild: () => rebuilt++, ...quiet });
  assert.equal(r.pushed, true);
  assert.ok(git.calls.some((c) => c.join(" ") === "fetch origin"));
  assert.ok(!git.calls.some((c) => c.join(" ").startsWith("rebase")), "生成物不该 rebase");
  assert.equal(rebuilt, 1, "应该按回调重建一次");
  assert.equal(pushTimes, 2);
});

test("远端分叉又没有重建回调：打印明细并失败，不硬推", () => {
  let conflicted = 0;
  const git = stubGit([
    [/^status --porcelain/, () => ({ stdout: "M a.html" })],
    [/^push/, () => ({ status: 1, stderr: "! [rejected] (fetch first)" })]
  ]);
  assert.throws(
    () => publish("msg", { git, pause: () => {}, fail: throwFail, onConflict: () => conflicted++, ...quiet }),
    /冲突/
  );
  assert.equal(conflicted, 1);
});

test("重建过程出错：打印明细并失败", () => {
  let conflicted = 0;
  const git = stubGit([
    [/^status --porcelain/, () => ({ stdout: "M a.html" })],
    [/^push/, () => ({ status: 1, stderr: "! [rejected] (fetch first)" })]
  ]);
  assert.throws(
    () =>
      publish("msg", {
        git,
        pause: () => {},
        fail: throwFail,
        onConflict: () => conflicted++,
        rebuild: () => {
          throw new Error("reset 失败");
        },
        ...quiet
      }),
    /重建失败/
  );
  assert.equal(conflicted, 1);
});

test("推送连续失败 4 次后放弃，不做假成功", () => {
  let pauses = 0;
  const git = stubGit([
    [/^status --porcelain/, () => ({ stdout: "M a.html" })],
    [/^push/, () => ({ status: 128, stderr: "fatal: unable to access remote" })],
    [/^rev-parse HEAD/, () => ({ stdout: "abc\n" })]
  ]);
  assert.throws(
    () =>
      publish("msg", {
        git,
        pause: () => pauses++,
        fail: throwFail,
        ...quiet
      }),
    /4 次都没成功/
  );
  assert.equal(pauses, 4);
  assert.equal(git.calls.filter((c) => c[0] === "push").length, 4);
});

test("远端迟迟收不到提交时不算成功", () => {
  let pushes = 0;
  const git = stubGit([
    [/^status --porcelain/, () => ({ stdout: "M a.html" })],
    [/^push/, () => (pushes++, { status: 0 })],
    [/^rev-parse HEAD/, () => ({ stdout: "abc\n" })],
    [/^ls-remote/, () => ({ stdout: "zzz\trefs/heads/main\n" })]
  ]);
  assert.throws(
    () => publish("msg", { git, pause: () => {}, fail: throwFail, ...quiet }),
    /未被远端确认/
  );
  assert.equal(pushes, 1 + 3);
});

test("等线上生效：第二次轮询看到新版本", () => {
  let n = 0;
  const pauses = [];
  const live = waitLive(153, {
    liveUrl: "https://example.test/cultivated",
    http: () => (++n === 1 ? { status: 0, body: '?v=152' } : { status: 0, body: '?v=153' }),
    pause: (ms) => pauses.push(ms),
    ok: () => {},
    log: () => {}
  });
  assert.equal(live, true);
  assert.equal(pauses.length, 1);
});

test("等线上生效：轮询用完仍没看到，返回 false 而不是假装成功", () => {
  let errors = 0;
  const live = waitLive(153, {
    liveUrl: "https://example.test",
    http: () => ({ status: 0, body: '?v=152' }),
    pause: () => {},
    ok: () => {},
    log: () => {},
    err: () => errors++,
    tries: 3
  });
  assert.equal(live, false);
  assert.equal(errors, 1);
});
