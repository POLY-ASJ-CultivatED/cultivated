import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { acquireLock, releaseLock, lockStatus, LOCK_FILE } from "../lib/lock.mjs";

const tmpTools = () => fs.mkdtempSync(path.join(os.tmpdir(), "lock-check-"));
const plant = (dir, pid, at) => fs.writeFileSync(LOCK_FILE(dir), pid + " " + at);

test("别的活进程占着锁时拿不到，进程没了就能接管", () => {
  const dir = tmpTools();
  plant(dir, 1, Date.now()); // PID 1 一定活着
  const denied = acquireLock(dir, "测试");
  assert.equal(denied.ok, false);
  assert.match(denied.message, /正在跑/);
  plant(dir, 999999, Date.now()); // 这个 PID 不存在
  assert.equal(acquireLock(dir, "接管").ok, true);
  releaseLock(dir);
  assert.equal(lockStatus(dir), null);
});

test("超过两小时的锁视为过期", () => {
  const dir = tmpTools();
  plant(dir, process.pid, Date.now() - 3 * 60 * 60 * 1000);
  assert.equal(acquireLock(dir, "过期").ok, true);
  releaseLock(dir);
});

test("别人的锁不会被自己释放", () => {
  const dir = tmpTools();
  plant(dir, 999999, Date.now());
  releaseLock(dir);
  assert.ok(fs.existsSync(LOCK_FILE(dir)));
  fs.rmSync(LOCK_FILE(dir), { force: true });
});
