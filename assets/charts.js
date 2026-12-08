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
    /* 票 05：数据优先读 data-pct；旧的 style="width:X%" 仍兼容（迁移期双读，不用一次改完） */
    var attr = fill.getAttribute("data-pct");
    if (attr !== null && attr !== "") {
      return Math.max(0, Math.min(100, parseFloat(attr) || 0));
    }
    var w = fill.getAttribute("style") || "";
    var m = w.match(/width\s*:\s*([0-9.]+)%/);
    if (m) return Math.max(0, Math.min(100, parseFloat(m[1])));
    return 0;
  }

  function toneOf(row) {
    var bar = row.querySelector(".bar, .mx-bar-track");
    if (!bar) return "accent";
    if (bar.classList.contains("ink")) return "ink";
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

  function node(tag, attrs, cls) {    var n = document.createElementNS(SVG_NS, tag);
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

  /* 票 05：宽度不再写死在 HTML 里。data-pct 是唯一数据源，
     这里把它落成元素的 width，CSS 只负责外观。 */
  function applyPct(host) {
    var fills = host.querySelectorAll(".bar i[data-pct], .mx-bar-fill[data-pct]");
    for (var i = 0; i < fills.length; i++) {
      var p = Math.max(0, Math.min(100, parseFloat(fills[i].getAttribute("data-pct")) || 0));
      fills[i].style.width = p + "%";
    }
  }

  function draw(host) {
    applyPct(host);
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

    /* 票 04：SVG 文字不会自动省略，长标签会直接压到右侧数值上。
       这里按「标签最多占 62% 宽度」实测截断，完整文案仍留在 aria-label 里。 */
    function fitLabel(el, text, maxW) {
      el.textContent = text;
      if (typeof el.getComputedTextLength !== "function") return;
      var full = text;
      try {
        if (el.getComputedTextLength() <= maxW) return;
        var lo = 1, hi = full.length;
        while (lo < hi) {
          var mid = Math.ceil((lo + hi) / 2);
          el.textContent = full.slice(0, mid) + "\u2026";
          if (el.getComputedTextLength() <= maxW) lo = mid; else hi = mid - 1;
        }
        el.textContent = full.slice(0, Math.max(1, lo)) + "\u2026";
      } catch (e) { el.textContent = full; }
    }

    rows.forEach(function (r, i) {
      var top = i * ROW_H;
      var lab = node("text", { x: 0, y: top + 11 }, "c-label");
      /* 完整标签留在读屏用的 aria-label 里，可见文字按宽度截断 */
      if (r.label) lab.setAttribute("aria-label", r.label);
      fitLabel(lab, r.label, Math.max(60, w * 0.62));
      /* 错峰序号给可见文字用：淡入必须打在看得见的元素上（票 01） */
      lab.style.setProperty("--i", i);
      svg.appendChild(lab);

      // 数值与标签同一行右对齐，但左侧留出 2px 视觉余量：
      // x=w 时 text-anchor:end 会把最后一字形压在容器边界上，看着像被切掉
      var val = node("text", { x: Math.max(0, w - 2), y: top + 11, "text-anchor": "end" }, "c-val");
      val.textContent = r.val;
      val.style.setProperty("--i", i);
      svg.appendChild(val);

      var by = top + barTop;
      svg.appendChild(node("rect", {
        x: 0, y: by, width: w, height: BAR_H, rx: BAR_H / 2
      }, "c-track"));

      var fw = Math.max(2, Math.round(w * r.pct / 100));
      var fillRect = node("rect", {
        x: 0, y: by, width: fw, height: BAR_H, rx: BAR_H / 2
      }, r.tone === "ghost" ? "c-fill c-fill-ghost" : r.tone === "ink" ? "c-fill c-fill-ink" : "c-fill");
      fillRect.style.setProperty("--i", i);
      if (r.tone === "ghost") fillRect.style.fill = "url(#" + id + ")";
      svg.appendChild(fillRect);
    });

    var old = host.querySelector("svg.c-chart");
    if (old) host.removeChild(old);
    host.appendChild(svg);
  }

  function f2(n) { return Math.round(n * 100) / 100; }

  /* 环形的一段扇区：外弧顺时针、内弧逆时针，拼成一个环形切口 */
  function sector(cx, cy, ro, ri, a0, a1) {
    var ox0 = cx + ro * Math.sin(a0), oy0 = cy - ro * Math.cos(a0);
    var ox1 = cx + ro * Math.sin(a1), oy1 = cy - ro * Math.cos(a1);
    var ix1 = cx + ri * Math.sin(a1), iy1 = cy - ri * Math.cos(a1);
    var ix0 = cx + ri * Math.sin(a0), iy0 = cy - ri * Math.cos(a0);
    // 跨度超过半圈必须用大弧，否则整段会被画成小弧
    var large = (a1 - a0) > Math.PI ? 1 : 0;
    return "M" + f2(ox0) + " " + f2(oy0) +
      "A" + f2(ro) + " " + f2(ro) + " 0 " + large + " 1 " + f2(ox1) + " " + f2(oy1) +
      "L" + f2(ix1) + " " + f2(iy1) +
      "A" + f2(ri) + " " + f2(ri) + " 0 " + large + " 0 " + f2(ix0) + " " + f2(iy0) + "Z";
  }

  /* 环形图：段与段之间留 2° 缝，整圈时退化成圆环，中间留洞给 HTML 文本 */
  function donut(host, segments, opts) {
    var segs = segments || [];
    if (!segs.length) return;
    var width = host.getBoundingClientRect ? Math.round(host.getBoundingClientRect().width) : 0;
    var size = Math.max(120, Math.min(168, width || 168));
    var cx = size / 2, cy = size / 2;
    var ro = size / 2 - 1, ri = size * 0.345;
    var total = segs.reduce(function (a, s) { return a + (s.pct || 0); }, 0) || 100;
    var gap = segs.length > 1 ? 2 * Math.PI / 180 : 0;
    var svg = node("svg", {
      viewBox: "0 0 " + size + " " + size, width: size, height: size, role: "img"
    }, "c-donut");
    if (opts && opts.aria) svg.setAttribute("aria-label", opts.aria);
    var at = 0;
    segs.forEach(function (s) {
      var span = (s.pct || 0) / total * Math.PI * 2;
      var a0 = at + gap / 2, a1 = at + span - gap / 2;
      at += span;
      var cls = "c-donut-seg" + (s.tone === "b" ? " b" : "");
      var shape;
      if (a1 - a0 >= Math.PI * 2 - 0.01) {
        shape = node("circle", {
          cx: f2(cx), cy: f2(cy), r: f2((ro + ri) / 2),
          "stroke-width": f2(ro - ri), fill: "none"
        }, cls);
      } else if (a1 > a0) {
        shape = node("path", { d: sector(cx, cy, ro, ri, a0, a1) }, cls);
      } else {
        return;
      }
      if (s.label) {
        var t = node("title", {});
        t.textContent = s.label;
        shape.appendChild(t);
      }
      svg.appendChild(shape);
    });
    var old = host.querySelector("svg.c-donut");
    if (old) host.removeChild(old);
    host.insertBefore(svg, host.firstChild);
  }

  /* 堆叠条：整条常圆角，段间留 3px 缝，段本身也是圆角 */
  function stack(host, segments) {
    var segs = segments || [];
    if (!segs.length) return;
    var w = measure(host);
    var h = 26;
    var total = segs.reduce(function (a, s) { return a + (s.pct || 0); }, 0) || 100;
    var svg = node("svg", {
      viewBox: "0 0 " + w + " " + h, width: w, height: h, role: "img",
      "aria-label": segs.map(function (s) { return (s.label || "") + " " + (s.pct || 0) + "%"; }).join(", ")
    }, "c-stack");
    svg.appendChild(node("rect", { x: 0, y: 0, width: w, height: h, rx: h / 2 }, "c-stack-track"));
    var x = 0;
    segs.forEach(function (s) {
      var sw = Math.max(8, Math.round(w * (s.pct || 0) / total));
      var cls = "c-stack-seg" + (s.tone === "b" ? " b" : "");
      var seg = node("rect", {
        x: f2(Math.min(x, w - 8)),
        y: 0,
        width: f2(Math.max(4, Math.min(sw - 3, w - x - 1))),
        height: h,
        rx: 6
      }, cls);
      if (s.label) {
        var t = node("title", {});
        t.textContent = s.label;
        seg.appendChild(t);
      }
      svg.appendChild(seg);
      x += sw;
    });
    var old = host.querySelector("svg.c-stack");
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

  window.CE_CHARTS = { buildAll: buildAll, donut: donut, stack: stack };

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
