import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

/*
 * 首帧语言闸门的护栏。
 *
 * 站点默认语言是英文，但静态 HTML 正文写的是中文，靠 app.js 用词库换文。
 * 没有闸门时，浏览器先画中文、几十毫秒后才换成英文，每次切页都闪一下。
 * style.css 的闸门先把 [data-i18n] 藏起来，app.js 换完文才放行。
 *
 * 这里拦四件事：闸门选择器在不在、CSS 兜底超时在不在、换完文（含抛错）放不放行、
 * app.js 自己有没有 1.5s 兜底。任何一条丢了，下次发布就会被拦。
 */

const HERE = path.dirname(fileURLToPath(import.meta.url));
// 两套布局都要认：源码是 site/assets/，部署副本把站点内容摊在仓库根（assets/）。
const ASSETS = [path.resolve(HERE, "../../site/assets"), path.resolve(HERE, "../../assets")].find((p) =>
  fs.existsSync(path.join(p, "style.css"))
);
assert.ok(ASSETS, "找不到站点资源目录（源码的 site/assets 或部署副本的 assets）");
const STYLE = fs.readFileSync(path.join(ASSETS, "style.css"), "utf8");
const APP = fs.readFileSync(path.join(ASSETS, "app.js"), "utf8");

function gateBlock() {
  const at = STYLE.indexOf("html:not([data-i18n-ready]) [data-i18n]");
  assert.ok(at >= 0, "style.css 里找不到首帧语言闸门的选择器");
  return STYLE.slice(at, at + 260);
}

/* 用最小假 DOM 跑 app.js：只关心它有没有把 data-i18n-ready 放出来 */
function runApp({ content, throwOnRead }) {
  const attrs = {};
  const el = {
    textContent: "中文原文",
    getAttribute() {
      if (throwOnRead) throw new Error("boom");
      return "k0001";
    },
    setAttribute() {}
  };
  const handlers = {};
  const documentElement = {
    lang: "en",
    setAttribute(k, v) {
      attrs[k] = v;
    },
    classList: { toggle() {} }
  };
  const document = {
    documentElement,
    readyState: "loading",
    querySelectorAll: (sel) => (sel === "[data-i18n]" ? [el] : []),
    querySelector: () => null,
    addEventListener: (ev, fn) => {
      (handlers[ev] ||= []).push(fn);
    },
    dispatchEvent() {},
    createElement: () => ({})
  };
  const sandbox = {
    window: { CE_CONTENT: content, matchMedia: () => ({ matches: false }), location: { href: "/index.html" } },
    document,
    setTimeout,
    clearTimeout,
    console,
    localStorage: { getItem: () => "en", setItem() {} },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame() {},
    navigator: { userAgent: "node" }
  };
  sandbox.window.document = document;
  vm.runInNewContext(APP, sandbox, { filename: "app.js" });
  return {
    attrs,
    fire() {
      for (const fn of handlers.DOMContentLoaded || []) {
        try {
          fn();
        } catch {
          // app.js 后续挂载在假 DOM 上会抛错，这里只关心闸门放行
        }
      }
    }
  };
}

test("闸门选择器还在，默认把带 data-i18n 的文字藏起来", () => {
  const block = gateBlock();
  assert.match(block, /visibility:\s*hidden/, "闸门必须用 visibility: hidden（不占位变化，放行不重排）");
});

test("闸门有纯 CSS 兜底：JS 没加载进来时文字也会自己露出来", () => {
  assert.match(STYLE, /@keyframes ce-i18n-gate/, "缺 ce-i18n-gate 关键帧，JS 挂掉会白屏");
  assert.match(gateBlock(), /forwards/, "兜底动画要 forwards，放行后保持可见");
});

test("换完文立刻放行：DOMContentLoaded 之后 data-i18n-ready 必须被设置", () => {
  const run = runApp({ content: { k0001: { zh: "首页", en: "Home" } } });
  assert.equal(run.attrs["data-i18n-ready"], undefined, "加载阶段闸门应该是关着的");
  run.fire();
  assert.equal(run.attrs["data-i18n-ready"], "", "换完文必须放行，否则正文一直藏着");
});

test("换文抛错也放行：applyStatic 用 finally 兜住", () => {
  const run = runApp({ content: { k0001: { zh: "首页", en: "Home" } }, throwOnRead: true });
  run.fire();
  assert.equal(run.attrs["data-i18n-ready"], "", "某个词条出错也不能让整页文字一直藏着");
});

test("app.js 自己挂了 1.5s 兜底定时器", () => {
  assert.match(
    APP,
    /setTimeout\([\s\S]{0,240}data-i18n-ready/,
    "app.js 顶部缺少兜底定时器：换文中途卡住或没等到 DOMContentLoaded 时会一直白着"
  );
});
