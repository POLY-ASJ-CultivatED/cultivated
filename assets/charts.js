/* CultivatED — 数据图表渲染
 * 把页面里已经存在的 .chart / .mx-chart 条（.bar-row / .mx-bar-row）改画成内联 SVG：
 * 1:1 像素（文字不随容器缩放）、带 25/50/75 参考线、旧期系列用斜线纹理（黑白打印也分得开）。
 * 原来的文字行保留在 DOM 里（.chart-src，视觉隐藏），屏幕阅读器读得到，语言切换时也靠它重画。
 * 无依赖；window.CE_CHARTS = { buildAll }。
 */
(function () {
  "use strict";

  var ROW_H = 32;
  var BAR_H = 8;
  var SVG_NS = "http://www.w3.org/2000/svg";
  var seq = 0;

  function lang() {
    return (document.documentElement.lang || "en").indexOf("zh") === 0 ? "zh" : "en";
  }

  function txt(el) {
    return el ? (el.textContent || "").replace(/\s+/g, " ").trim() : "";
  }

  function pctOf(row) {
    var fill = row.querySelector(".bar i, .mx-bar-fill");
    if (!fill) return 0;
    var w = fill.getAttribute("style") || "";
    var m = w.match(/width\s*:\s*([0-9.]+)%/);
    if (m) return Math.max(0, Math.min(100, parseFloat(m[1])));
    return Math.max(0, Math.min(100, parseFloat(fill.getAttribute("data-pct")) || 0));
  }

  function toneOf(row) {
    var bar = row.querySelector(".bar, .mx-bar-track");
    if (!bar) return "accent";
    if (bar.classList.contains("ghost")) return "ghost";
    if (bar.classList.contains("accent")) return "accent";
    return "accent";
  }

  function collect(host) {
    var rows = host.querySelectorAll(".bar-row, .mx-bar-row");
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      out.push({
        label: txt(r.querySelector(".bar-label, .mx-bar-lab")),
        val: txt(r.querySelector(".bar-val, .mx-bar-val")),
        pct: pctOf(r),
        tone: toneOf(r),
        el: r
      });
    }
    return out;
  }

  function node(tag, attrs, cls) {
    var n = document.createElementNS(SVG_NS, tag);
    if (cls) n.setAttribute("class", cls);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) n.setAttribute(k, attrs[k]);
    return n;
  }

  function measure(host) {
    var w = host.clientWidth;
    if (!w) {
      var style = window.getComputedStyle ? window.getComputedStyle(host) : null;
      w = style ? parseFloat(style.width) : 0;
    }
    return Math.max(220, Math.round(w || 320));
  }

  function draw(host) {
    var rows = collect(host);
    if (!rows.length) return;

    /* 原文字行移进视觉隐藏容器：屏幕阅读器、语言切换都还用它 */
    var src = host.querySelector(".chart-src");
    if (!src) {
      src = document.createElement("div");
      src.className = "chart-src";
      host.insertBefore(src, host.firstChild);
    }
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].el.parentNode !== src) src.appendChild(rows[i].el);
    }

    var w = measure(host);
    var h = rows.length * ROW_H + 2;
    var id = "cech" + (++seq);

    var svg = node("svg", {
      viewBox: "0 0 " + w + " " + h,
      width: w,
      height: h,
      role: "img"
    }, "c-chart");

    /* 读屏与悬停都用一句话说清这是什么 */
    var spoken = rows.map(function (r) {
      return (r.label ? r.label + " " : "") + r.val;
    }).join(lang() === "zh" ? "；" : "; ");
    svg.setAttribute("aria-label", (lang() === "zh" ? "条形图：" : "Bar chart: ") + spoken);

    /* 斜线纹理：旧期系列不靠颜色区分 */
    var defs = node("defs", {});
    var pat = node("pattern", {
      id: id,
      width: 6,
      height: 6,
      patternUnits: "userSpaceOnUse",
      patternTransform: "rotate(45)"
    });
    var line = node("line", { x1: 0, y1: 0, x2: 0, y2: 6 }, "c-hatch");
    pat.appendChild(line);
    defs.appendChild(pat);
    svg.appendChild(defs);

    var barTop = 16;
    var gridBottom = (rows.length - 1) * ROW_H + barTop + BAR_H;
    [0.25, 0.5, 0.75].forEach(function (f) {
      svg.appendChild(node("line", {
        x1: Math.round(w * f),
        y1: barTop,
        x2: Math.round(w * f),
        y2: gridBottom
      }, "c-grid"));
    });

    rows.forEach(function (r, i) {
      var top = i * ROW_H;
      var lab = node("text", { x: 0, y: top + 11 }, "c-label");
      lab.textContent = r.label;
      svg.appendChild(lab);

      var val = node("text", { x: w, y: top + 11, "text-anchor": "end" }, "c-val");
      val.textContent = r.val;
      svg.appendChild(val);

      var by = top + barTop;
      svg.appendChild(node("rect", {
        x: 0, y: by, width: w, height: BAR_H, rx: BAR_H / 2
      }, "c-track"));

      var fw = Math.max(2, Math.round(w * r.pct / 100));
      var fillRect = node("rect", {
        x: 0, y: by, width: fw, height: BAR_H, rx: BAR_H / 2
      }, r.tone === "ghost" ? "c-fill c-fill-ghost" : "c-fill");
      if (r.tone === "ghost") fillRect.style.fill = "url(#" + id + ")";
      svg.appendChild(fillRect);
    });

    var old = host.querySelector("svg.c-chart");
    if (old) host.removeChild(old);
    host.appendChild(svg);
  }

  function buildAll() {
    var hosts = document.querySelectorAll(".chart, .mx-chart");
    for (var i = 0; i < hosts.length; i++) {
      if (hosts[i].classList.contains("chart-empty")) continue;
      try { draw(hosts[i]); } catch (e) {}
    }
  }

  window.CE_CHARTS = { buildAll: buildAll };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildAll);
  } else {
    buildAll();
  }

  document.addEventListener("ce:langchange", buildAll);

  /* 容器宽度变了要重画：按像素画的图不会自己跟着走 */
  var t = null;
  window.addEventListener("resize", function () {
    clearTimeout(t);
    t = setTimeout(buildAll, 160);
  });
})();
