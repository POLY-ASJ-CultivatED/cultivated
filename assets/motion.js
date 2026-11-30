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

  window.CE_MOTION = { rescan: runAll };
})();
