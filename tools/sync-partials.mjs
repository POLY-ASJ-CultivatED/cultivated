#!/usr/bin/env node
/**
 * 一次跑完所有 partial 同步：页脚 + 顶栏。
 *
 * ce.mjs 的 build / deploy 与 check 都只调这一个命令，所以以后再加一种
 * 「单一来源」（比如页面头部登记表）只要往 ADAPTERS 里加一行，不用改 ce.mjs。
 *
 *   node tools/sync-partials.mjs         写回所有页面
 *   node tools/sync-partials.mjs --check 只比对，不一致 exit 1
 */
import path from "node:path";
import { runAll } from "./lib/partial-sync.mjs";
import { syncFooter } from "./sync-footer.mjs";
import { syncNav } from "./sync-shell.mjs";

const ADAPTERS = [
  ["页脚", ({ write }) => syncFooter({ write })],
  ["顶栏", ({ write }) => syncNav({ write })]
];

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  runAll(ADAPTERS);
}
