/* CultivatED — motion behaviour
 * 1) 图片两段加载   2) 数字滚动   3) 图表生长
 * 4) 导航选中胶囊滑动   5) 骨架屏占位
 * 全部可被系统「减少动态效果」关掉。
 */
(function () {
  "use strict";

  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduced = !!(mq && mq.matches);

  var root = document.documentElement;
  root.classList.add("ce-motion");
  if (reduced) root.classList.add("ce-reduced");

  if (mq && mq.addEventListener) {
    mq.addEventListener("change", function (e) {
      reduced = e.matches;
      root.classList.toggle("ce-reduced", reduced);
      if (reduced) document.querySelectorAll("img").forEach(function (i) { i.classList.add("img-in"); });
    });
  }

  /* ---------------- 1. 图片：解码完再淡入，避免半张图 ---------------- */
  function markImg(img) {
    if (img.classList.contains("img-in")) return;
    if (img.complete && img.naturalWidth) {
      img.classList.add("img-in");
      return;
    }
    img.addEventListener("load", function () { img.classList.add("img-in"); }, { once: true });
    img.addEventListener("error", function () { img.classList.add("img-in"); }, { once: true });
  }

  function scanImages() {
    document.querySelectorAll("img:not(.img-in)").forEach(markImg);
  }

  /* ---------------- 2. 数字滚动 ---------------- */
  var counted = new WeakSet();

  function fmtNumber(v, dec) {
    return v.toLocaleString("en-US", {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec
    });
  }

  function setupCounter(el) {
    if (counted.has(el) || reduced) return;
    var raw = (el.textContent || "").trim();
    // 只让「会一路累积的东西」跳字：时长 17:43、百分比 -69%。
    // 组员数 8、交稿日 12.18 是标记，不是累加量，跳字反而读错，直接静态显示。
    var isTime = /^\d{1,3}:\d{2}$/.test(raw);
    var isPct = /^-?\d+(?:\.\d+)?%$/.test(raw);
    if (!isTime && !isPct) return;

    var dur = 900;
    var top = 0;
    var render;

    if (isTime) {
      var parts = raw.split(":");
      top = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
      if (!isFinite(top) || top <= 0) return;
      render = function (v) {
        var sec = Math.max(0, Math.round(v));
        return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2);
      };
    } else {
      var pctTxt = raw.replace("%", "");
      var dec = (pctTxt.split(".")[1] || "").length;
      top = parseFloat(pctTxt.replace(/,/g, ""));
      if (!isFinite(top) || top === 0) return;
      render = function (v) { return fmtNumber(v, dec) + "%"; };
    }

    counted.add(el);
    el.textContent = render(0);

    if (!("IntersectionObserver" in window)) {
      el.textContent = raw;
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.disconnect();
        var t0 = performance.now();
        (function step(now) {
          var p = Math.min(1, (now - t0) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = render(top * eased);
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = raw;
        })(performance.now());
      });
    }, { threshold: 0.5 });
    io.observe(el);
  }

  function scanCounters() {
    document.querySelectorAll(".stat b, [data-count]").forEach(setupCounter);
  }

  /* ---------------- 3. 图表生长 ---------------- */
  var chartIO = null;

  function scanCharts() {
    var charts = document.querySelectorAll(".chart:not(.in)");
    if (!charts.length) return;
    if (!("IntersectionObserver" in window)) {
      charts.forEach(function (c) { c.classList.add("in"); });
      return;
    }
    if (!chartIO) {
      chartIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          chartIO.unobserve(entry.target);
        });
      }, { threshold: 0.2 });
    }
    charts.forEach(function (c) {
      c.querySelectorAll(".bar, .col").forEach(function (b, i) {
        b.style.setProperty("--i", String(Math.min(i, 12)));
      });
      chartIO.observe(c);
    });
  }

  /* ---------------- 4. 导航选中胶囊滑动（跨页 FLIP） ---------------- */
  function setupNavPill() {
    var nav = document.querySelector(".nav");
    if (!nav) return;
    var cur = nav.querySelector('a[aria-current="page"]');
    if (!cur) return;
    // 窄屏导航会横向裁切：把当前项滚到中间，只滚一次，不做动画
    var center = function () {
      var target = cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2;
      if (nav.scrollLeft !== Math.max(0, target)) nav.scrollLeft = Math.max(0, target);
    };
    center();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(center).catch(function () {});
    window.addEventListener("load", center);
  }

  /* ---------------- 5. 骨架屏：内容还没渲染时先给形状 ---------------- */
  function setupSkeletons() {
    // 只给还没填充的空容器放占位，渲染完由 app.js 覆盖
    document.querySelectorAll("[data-skeleton]").forEach(function (el) {
      if (el.children.length) return;
      var n = parseInt(el.getAttribute("data-skeleton"), 10) || 3;
      var html = "";
      for (var i = 0; i < n; i++) {
        html += '<div class="sk" style="height:96px;margin-bottom:12px;opacity:' +
                (1 - i * 0.18).toFixed(2) + '"></div>';
      }
      el.innerHTML = html;
    });
  }

  /* ---------------- 启动 & 动态内容监听 ---------------- */
  function runAll() {
    scanImages();
    scanCounters();
    scanCharts();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runAll);
  } else {
    runAll();
  }

  window.addEventListener("load", runAll);

  /* 兜底：3 秒后已下载完的图一定显示；8 秒后全部显示，绝不留白 */
  window.addEventListener("load", function () {
    setTimeout(function () {
      document.querySelectorAll("img:not(.img-in)").forEach(function (img) {
        if (img.complete) img.classList.add("img-in");
      });
    }, 3000);
    setTimeout(function () {
      document.querySelectorAll("img:not(.img-in)").forEach(function (img) {
        img.classList.add("img-in");
      });
    }, 8000);
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) runAll(); });

  if ("MutationObserver" in window) {
    var pending = false;
    var mo = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () {
        pending = false;
        scanImages();
        scanCounters();
        scanCharts();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  function setupHead() {
    var head = document.querySelector(".site-head");
    if (!head) return;
    var measureHead = function () {
      document.documentElement.style.setProperty("--head-h", head.offsetHeight + "px");
    };
    measureHead();
    if (window.ResizeObserver) new ResizeObserver(measureHead).observe(head);
    else window.addEventListener("resize", measureHead, { passive: true });
  }

  function setupToc() {
    /* 有 toc-rail 的页面由 toc-rail.js 独占高亮，避免两套逻辑互相覆盖 */
    if (document.querySelector("[data-toc-rail]")) return;
    var toc = document.querySelector(".toc-list");
    if (!toc || !("IntersectionObserver" in window)) return;
    var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    var targets = links.map(function (a) {
      var id = a.getAttribute("href").slice(1);
      try { return document.getElementById(decodeURIComponent(id)); } catch (e) { return null; }
    }).filter(Boolean);
    if (!targets.length) return;

    var head = document.querySelector(".site-head");
    var activate = function (id) {
      links.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + id;
        if (on) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    };
    links.forEach(function (a) {
      a.addEventListener("click", function () { activate(a.getAttribute("href").slice(1)); });
    });
    var initial = location.hash.slice(1);
    activate(targets.some(function (s) { return s.id === initial; }) ? initial : targets[0].id);

    var io = new IntersectionObserver(function (entries) {
      var visible = entries.filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
      if (visible.length) activate(visible[0].target.id);
    }, { rootMargin: "-" + (head ? head.offsetHeight + 24 : 96) + "px 0px -55% 0px", threshold: 0 });
    targets.forEach(function (s) { io.observe(s); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    setupHead();
    setupNavPill();
    setupSkeletons();
    setupToc();
  });

  /* 阅读器：用观察哨兵代替滚动事件，页码由 preview.js 自己更新 */
  document.addEventListener("DOMContentLoaded", function () {
    var bar = document.querySelector(".pv-bar");
    if (!bar || !("IntersectionObserver" in window)) return;
    var sentinel = document.createElement("span");
    sentinel.setAttribute("aria-hidden", "true");
    sentinel.style.cssText = "position:absolute;top:8px;left:0;width:1px;height:1px;pointer-events:none;";
    bar.parentNode.insertBefore(sentinel, bar);
    var io = new IntersectionObserver(function (entries) {
      bar.classList.toggle("stuck", !entries[0].isIntersecting && entries[0].boundingClientRect.top < 0);
    });
    io.observe(sentinel);
  });

  function clearNavFocus() {
    var a = document.activeElement;
    if (a && a.closest && a.closest(".nav")) a.blur();
    document.querySelectorAll(".nav-pill").forEach(function (p) { p.remove(); });
  }
  clearNavFocus();
  window.addEventListener("pageshow", clearNavFocus);
  document.addEventListener("DOMContentLoaded", function () {
    clearNavFocus();
    setTimeout(clearNavFocus, 120);
  });

/* ---------------- 6. 静态内容编排（自动挂进场，不改 HTML） ----------------
     只处理「这一屏里没有卡片级 reveal」的直接子元素，避免和卡片自己的错峰打架。
     减少动态 / 无 IO 时整段跳过，内容保持直接可见。 */
  /* 全场只留一套 observer：先前这里是第二套（rootMargin 0 0 -20% 0 / threshold 0），
     与 app.js:772 的（0 0 -8% 0 / threshold 0.06）并存，同一元素被 observe 两次，
     先触发的 -8% 那套永远赢，-20% 从未生效。现在统一走 app.js，晚挂的 .reveal 由它补登记。
     preview.html 不加载 app.js，只有这一页需要自备兜底。 */
  var fallbackIO = null;
  var fallbackSeen = null;
  function observeReveals() {
    if (window.CE && typeof window.CE.observeReveals === "function") { window.CE.observeReveals(); return; }
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal:not(.in)").forEach(function (n) { n.classList.add("in"); });
      return;
    }
    if (!fallbackIO) {
      fallbackIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); fallbackIO.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
      fallbackSeen = new WeakSet();
    }
    document.querySelectorAll(".reveal:not(.in)").forEach(function (n) {
      /* 每个元素只 observe 一次，重复登记会让探针计数对不上 */
      if (fallbackSeen.has(n)) return;
      fallbackSeen.add(n);
      fallbackIO.observe(n);
    });
  }
  var STORY_INTRO_KEY = "ce-story-intro-seen";
  /* ── 入场动效覆盖策略（全站唯一入口，改这里就够） ────────────────
     1. 首屏：choreHero() → choreograph(true)，hero 里的块不等滚动直接播，
        保证第一眼就有动静。只有首页这样用（其它页第一屏是静态页头）。
     2. 其余：页面加载后 900ms / 2200ms 各扫一次，给每个 section 的首块挂
        .reveal；还没靠近视口的由 scroll / resize 触发懒挂载补挂
        （rAF 批处理 + 150ms 时间闸，不逐帧读布局）。
     3. 结果：15 个页面里 14 个有 section 的都覆盖（73 个节，每节一个入场点）；
        preview.html 是纯 JS 壳、无 section，靠注入内容后调 CE_MOTION.rescan。
     4. 手写 .reveal 由 eligible() 跳过，不会重复挂。
     5. 减少动态：prefers-reduced-motion 命中时 transform 归零、--m-instant 压到 .01ms，
        全部动画退化为瞬时完成，不保留位移。
     6. 一次性的：进入 .in 后立即 unobserve，不循环、不重复播。
     注意：不要在这里加无限循环动画；需要常驻动效的走 CSS，不进本函数。 */
  function choreograph(force, lazy) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    /* 完整故事：只有第一次进入时整页做一次入场，之后不再逐元素淡入 */
    /* 页面已改名，旧判定 /\/story\.html$/ 一年多没命中过：根目录 story-our-climate.html，
       artifacts/ 下 story-food.html / story-world.html。三个页面的 body 都没有可用标记
       （<body> 裸标签），所以只能按路径匹配。 */
    if (/\/story(?:-(?:our-)?(?:climate|food|world))?\.html$/.test(location.pathname)) {
      var seen = false;
      try { seen = localStorage.getItem(STORY_INTRO_KEY) === "1"; } catch (e) { seen = true; }
      if (!seen) {
        document.body.classList.add("story-intro");
        try { localStorage.setItem(STORY_INTRO_KEY, "1"); } catch (e) { /* 隐私模式忽略 */ }
        setTimeout(function () { document.body.classList.remove("story-intro"); }, 1400);
        return;
      }
      return;
    }
    function eligible(k) {
      if (!k.tagName || /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|SECTION)$/.test(k.tagName)) return false;
      if (k.classList.contains("reveal")) return false;
      if (k.querySelector(".reveal")) return false;
      if (k.querySelector("table")) return false;
      if (k.hasAttribute("data-noreveal")) return false;
      return true;
    }
    /* 单层包裹（.wrap / .hero-grid …）逐层钻进去，最多 3 层，让屏内元素分层而不是整屏一起淡入 */
    function targets(g) {
      var kids = Array.prototype.filter.call(g.children, eligible);
      var guard = 0;
      while (kids.length === 1 && guard++ < 3 &&
             /(^|\s)(wrap|hero-grid|hero-copy|sec-head)(\s|$)/.test(kids[0].className || "")) {
        var inner = Array.prototype.filter.call(kids[0].children, eligible);
        if (!inner.length) break;
        kids = inner;
      }
      /* 首屏布局壳（hero-grid / hero-copy）继续摊平，让标题、正文、按钮各自出场 */
      var flat = kids;
      for (var pass = 0; pass < 2; pass++) {
      var next = [];
      flat.forEach(function (k) {
        if (/^(\s)*(hero-grid|hero-copy)(\s)*$/.test(k.className || "")) {
          var inner = Array.prototype.filter.call(k.children, eligible);
          if (inner.length) { next = next.concat(inner); return; }
        }
        next.push(k);
      });
      flat = next;
      }
      return flat.slice(0, 8);
    }
    /* 每节只挂首块：优先 .wrap 的第一个可进场子元素，退化为 h2 之后的第一块。
       正文段落不再逐个进场——story 首屏曾同时有 39 个透明元素。 */
    function headBlock(g) {
      var kids = Array.prototype.filter.call((g.querySelector(".wrap") || g).children, eligible);
      if (kids.length) return [kids[0]];
      var h2 = g.querySelector("h2");
      if (h2) {
        var n = h2.nextElementSibling;
        while (n && !eligible(n)) n = n.nextElementSibling;
        if (n) return [n];
      }
      return [];
    }
    var scope = force ? document.querySelectorAll(".hero") : document.querySelectorAll("section, .hero");
    Array.prototype.forEach.call(scope, function (g) {
      if (g.closest("header, footer, nav, .no-reveal")) return;
      /* 懒挂载：只给「即将进入视口」的 section 挂首块。一次性给全页 12 个节都挂上，
         整页会有二十多个元素同时变透明（审计基线 story 39 个），改成滚到附近再挂。 */
      if (!force) {
        var gr = g.getBoundingClientRect();
        if (gr.top > window.innerHeight * 1.6 || gr.bottom < -window.innerHeight * 0.5) return;
      }
      /* 非强制轮：已在视口里的块不挂进场，避免「先显示→消失→再淡入」的闪烁 */
      var list = force ? targets(g) : headBlock(g).filter(function (k) {
        var r = k.getBoundingClientRect();
        return r.top > window.innerHeight * 0.9 || r.bottom < 0;
      });
      list.forEach(function (k, i) { k.classList.add("reveal"); k.style.setProperty("--i", String(i)); });
    });
    observeReveals();
    /* 滚动补挂只登记 observer，不重复跑安全网（否则每次滚动都会叠一个 2.5s 定时器） */
    if (lazy) return;
    /* 安全网：2.5 秒后把已在视口内却还没进场的强制显示，绝不留白 */
    /* 首屏已经在视口里的内容视为预加载：直接可见，不做入场 */
    document.querySelectorAll(".reveal:not(.in)").forEach(function (n) {
      var box = n.getBoundingClientRect();
      if (box.top < window.innerHeight * 0.8) n.classList.add("instant");
    });
    setTimeout(function () {
      document.querySelectorAll(".reveal:not(.in)").forEach(function (n) {
        var r = n.getBoundingClientRect();
        if (r.top < window.innerHeight * 1.2 && r.bottom > -window.innerHeight * 0.2) n.classList.add("in");
      });
    }, 2500);
  }

  window.CE_MOTION = { rescan: runAll, choreograph: choreograph };
  function choreHero() { choreograph(true); }
  if (document.readyState === "complete") { setTimeout(choreHero, 40); }
  else { window.addEventListener("load", function () { setTimeout(choreHero, 40); }); }
  setTimeout(function () { choreograph(false); }, 900);
  setTimeout(function () { choreograph(false); }, 2200);
  /* 懒挂载补挂：滚动 / 改变宽度时最多每 150ms 补一次，给刚靠近视口的 section 挂首块。
     rAF 批处理 + 时间闸，避免每帧读一次布局。 */
  var choreLast = 0;
  var choreTick = 0;
  function choreOnScroll() {
    if (choreTick) return;
    choreTick = window.requestAnimationFrame(function () {
      choreTick = 0;
      var now = Date.now();
      if (now - choreLast < 150) return;
      choreLast = now;
      choreograph(false, true);
    });
  }
  window.addEventListener("scroll", choreOnScroll, { passive: true });
  window.addEventListener("resize", choreOnScroll, { passive: true });
})();
