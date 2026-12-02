/* 作品时间线：七件作品按交付日期落在 11 月到 12 月的一条轴上。
 *
 * 为什么是「每件一行」而不是「一条线上几个点」：
 * 数据里有三件作品的日期都是 11.29，挤在一条水平线上会互相盖住，
 * 一行一件可以保证每件都读得到，横向位置仍然表达时间先后。
 *
 * 数据源：CE_DATA.works 的 date 与 status（只读，不新增字段）。
 */
(function () {
  function lang() {
    try { return (localStorage.getItem("ce-lang") || "en").slice(0, 2) === "zh" ? "zh" : "en"; } catch (e) { return "en"; }
  }
  function tr(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    var C=window.CE_CONTENT||{}; if (typeof obj === "string" && C[obj]) return C[obj][lang()==="zh"?"zh":"en"]||C[obj].en||""; return lang() === "zh" ? (obj.zh || obj.en || "") : (obj.en || obj.zh || "");
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // 数据里的日期有三种写法：2026.11.29 / 11.02–11.20 / 12 月粗剪
  function dayKey(raw) {
    var s = String(raw || "").replace(/20\d\d\s*[.\-/年]\s*/, "");
    var m = s.match(/(\d{1,2})\s*[.\-/月]\s*(\d{1,2})?/);
    if (m) {
      var mo = parseInt(m[1], 10);
      var d = m[2] ? parseInt(m[2], 10) : 15;
      if (mo >= 1 && mo <= 12) return mo * 100 + d;
    }
    return 0;
  }
  function shortDate(raw) {
    var s = String(raw || "").replace(/20\d\d\s*[.\-/]\s*/, "");
    var m = s.match(/(\d{1,2})[.\-/](\d{1,2})/);
    return m ? m[1] + "." + m[2] : s;
  }

  var STATUS = { done: "is-done", wip: "is-wip", todo: "is-todo" };

  function render() {
    var host = document.querySelector("[data-viz-works]");
    if (!host) return;
    var works = ((window.CE_DATA || {}).works || []).slice();
    if (!works.length) { host.innerHTML = ""; return; }

    var rows = [];
    for (var i = 0; i < works.length; i++) {
      var w = works[i];
      // date 可能是字符串，也可能是 {zh,en} 双语对象，统一走 tr() 再解析
      var rawDate = tr(w.date);
      var key = dayKey(rawDate);
      // 没有日期的作品也要占一行（否则七件只显示六件），放在轴尾并标注待定
      rows.push({
        key: key || 9999,
        title: tr(w.title) || w.slug || "",
        date: key ? shortDate(rawDate) : (lang() === "zh" ? "待定" : "TBD"),
        status: w.status || "todo"
      });
    }
    if (!rows.length) { host.innerHTML = ""; return; }
    rows.sort(function (a, b) { return a.key - b.key; });

    var W = Math.max(320, host.clientWidth || 720);
    // 窄屏（手机）标题列最多占 38%，把剩下的宽度留给轴线，否则四个日期标签会叠在一起
    var labelW = Math.round(Math.min(240, Math.max(96, W * (W < 520 ? 0.38 : 0.3))));
    var rowH = 34;
    var padTop = 30;
    var padBottom = 14;
    var H = padTop + rows.length * rowH + padBottom;

    var lo = 1101, hi = 1220; // 11.01 → 12.20，够覆盖全部条目
    var x0 = labelW + 8;
    var x1 = W - 64;
    function xOf(k) {
      var f = (k - lo) / (hi - lo);
      if (f < 0) f = 0;
      if (f > 1) f = 1;
      return x0 + f * (x1 - x0);
    }

    var span = x1 - x0;
    var ticks = span < 260
      ? [{ k: 1101, t: "11.01" }, { k: 1218, t: "12.18" }]  // 窄屏只留首尾，否则标签互相压住
      : [{ k: 1101, t: "11.01" }, { k: 1115, t: "11.15" }, { k: 1201, t: "12.01" }, { k: 1218, t: "12.18" }];
    var svg = '<svg class="tl-svg" viewBox="0 0 ' + W + " " + H + '" width="100%" height="' + H + '" role="img" aria-hidden="true">';

    // 轴与刻度
    svg += '<line class="tl-axis" x1="' + x0 + '" y1="' + (padTop - 12) + '" x2="' + x1 + '" y2="' + (padTop - 12) + '"/>';
    for (var t = 0; t < ticks.length; t++) {
      var tx = xOf(ticks[t].k);
      svg += '<line class="tl-tick" x1="' + tx + '" y1="' + (padTop - 16) + '" x2="' + tx + '" y2="' + (padTop - 8) + '"/>';
      svg += '<text class="tl-ticktext" x="' + tx + '" y="' + (padTop - 20) + '" text-anchor="middle">' + ticks[t].t + "</text>";
    }

    // 每件一行：左侧标题、右侧圆点与日期
    for (var r = 0; r < rows.length; r++) {
      var y = padTop + r * rowH + rowH / 2;
      var maxChars = Math.max(10, Math.floor((labelW - 8) / 7));
      var ttl = rows[r].title.length > maxChars ? rows[r].title.slice(0, maxChars - 1) + "…" : rows[r].title;
      svg += '<line class="tl-rowline" x1="0" y1="' + (y + rowH / 2 - 2) + '" x2="' + (W - 6) + '" y2="' + (y + rowH / 2 - 2) + '"/>';
      svg += '<text class="tl-label" x="0" y="' + (y + 4) + '">' + esc(ttl) + "</text>";
      svg += '<line class="tl-stem" x1="' + xOf(rows[r].key) + '" y1="' + (y - 9) + '" x2="' + xOf(rows[r].key) + '" y2="' + (y + 9) + '"/>';
      svg += '<circle class="tl-dot ' + (STATUS[rows[r].status] || "is-todo") + '" cx="' + xOf(rows[r].key) + '" cy="' + y + '" r="5"/>';
      var dx = xOf(rows[r].key);
      var nearEnd = dx > W - 78;
      var dlabel = W < 520 ? shortDate(rows[r].date) : rows[r].date;
      svg += '<text class="tl-date" x="' + (nearEnd ? dx - 10 : dx + 10) + '" y="' + (y + 4) + '"' +
        (nearEnd ? ' text-anchor="end"' : "") + ">" + esc(dlabel) + "</text>";
    }
    svg += "</svg>";
    host.innerHTML = svg;
  }

  var timer = null;
  function schedule() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(render, 180);
  }

  function boot() {
    render();
    window.addEventListener("resize", schedule);
    document.addEventListener("ce:langchange", render);
  }

  window.CE = window.CE || {};
  window.CE.storyTimeline = { render: render };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
