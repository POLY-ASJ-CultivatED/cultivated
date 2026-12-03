/* Mission 详情页渲染：读 ?m=，从 CE.missionDetail 取数据。
   中英文切换时重渲染，不重建整个页面。 */
(function () {
  "use strict";

  var CE = (window.CE = window.CE || {});

  function lang() {
    try { return localStorage.getItem("ce-lang") === "zh" ? "zh" : "en"; } catch (e) { return "en"; }
  }

  function pick(obj, l) {
    if (obj == null) return "";
    var C = window.CE_CONTENT || {};
    if (typeof obj === "string") {
      return C[obj] ? (C[obj][l] || C[obj].en || C[obj].zh || "") : obj;
    }
    return obj[l] || obj.en || obj.zh || "";
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // 面包屑第二段跟当前任务名走；编号无效时整段去掉，只留「任务」。
  function setCrumb(txt) {
    var item = document.querySelector("#crumb-item");
    var name = document.querySelector("#crumb-name");
    if (!item || !name) return;
    item.hidden = !txt;
    if (txt) name.textContent = txt;
  }

  // 兜底页：?m= 缺失、编号不存在、或数据没加载出来时，明确说“没找到”，
  // 而不是悄悄拿 m9 顶上——那样链接错了用户也看不出来。
  function showMissing(l) {
    var zh = l === "zh";
    document.title = (zh ? "没找到这个任务" : "Mission not found") + " · CultivatED";

    // 静态托管没法按参数发不同的 meta，只能在无效参数时补一条 noindex。
    if (!document.querySelector('meta[name="robots"]')) {
      var meta = document.createElement("meta");
      meta.name = "robots";
      meta.content = "noindex";
      document.head.appendChild(meta);
    }

    var set = function (sel, txt) {
      var n = document.querySelector(sel);
      if (n) n.textContent = txt;
    };
    set("#m-code", zh ? "任务" : "Mission");
    set("#m-title", zh ? "没找到这个任务" : "Mission not found");
    set("#crumb-name", zh ? "没找到这个任务" : "Mission not found");
    set("#m-sub", zh
      ? "链接里的编号可能写错了，或者这个任务已经下线。"
      : "The link may be wrong, or this mission is no longer available.");
    set("#m-lede", "");
    setCrumb("");

    var top = document.querySelector(".mx-card-top");
    if (top) top.hidden = true;

    var wrap = document.querySelector("#m-sections");
    if (wrap) {
      wrap.innerHTML = "";
      wrap.appendChild(el("p", "mx-empty", zh
        ? "没有找到这个编号对应的任务内容。可以去任务列表看看现在有哪些任务。"
        : "There is no mission for this link. Go to the mission list to see what is available."));
      var back = el("p", "mx-links");
      var a = el("a", "act", zh ? "← 去看这个阶段的四个任务" : "← See the four missions");
      a.href = "artifacts/our-climate.html";
      back.appendChild(a);
      wrap.appendChild(back);
    }

    var outWrap = document.querySelector("#m-outputs-wrap");
    if (outWrap) outWrap.hidden = true;
    var links = document.querySelector("#m-links");
    if (links) links.textContent = "";
  }

  function requestedId() {
    var m = (location.search.match(/[?&]m=([\w-]+)/) || [])[1];
    return m && CE.missionDetail && CE.missionDetail[m] ? m : "";
  }

  // ---- 完整版渲染：分节 + 数字卡 + 图表 + 证据图 ----
  function metricRow(items, l) {
    var row = el("div", "metric-row");
    items.forEach(function (mt) {
      var card = el("div", "metric");
      card.appendChild(el("b", null, pick(mt.v, l)));
      card.appendChild(el("span", null, pick(mt.label, l)));
      row.appendChild(card);
    });
    return row;
  }

  function chartBlock(c, l) {
    var box = el("div", "pd-chart");
    var chart = el("div", "chart");
    (c.rows || []).forEach(function (r) {
      var row = el("div", "bar-row");
      row.appendChild(el("span", "bar-label", pick(r.label, l)));
      row.appendChild(el("span", "bar-val", pick(r.val, l)));
      var bar = el("span", "bar " + (r.ghost ? "ghost" : "accent"));
      var fill = el("i");
      fill.style.width = Math.max(2, Math.min(100, Number(r.pct) || 0)) + "%";
      bar.appendChild(fill);
      row.appendChild(bar);
      chart.appendChild(row);
    });
    box.appendChild(chart);
    if (c.legend) {
      var legend = el("div", "chart-legend");
      c.legend.forEach(function (k, i) {
        legend.appendChild(el("span", i === 1 ? "now" : null, pick(k, l)));
      });
      box.appendChild(legend);
    }
    if (c.caption) box.appendChild(el("p", "note", pick(c.caption, l)));
    return box;
  }

  function detailLinks(links, l) {
    var wrap = el("div", "mx-links");
    (links || []).forEach(function (x) {
      var a = el("a", "act", pick(x.label, l));
      a.href = x.href;
      wrap.appendChild(a);
    });
    return wrap;
  }

  // 小节图标：只用线条，跟着正文字色走
  var ICONS = {
    book: "M4 5c0-1 1-2 2-2h5v16H6c-1 0-2 1-2 2V5zM20 5c0-1-1-2-2-2h-5v16h5c1 0 2 1 2 2V5z",
    bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v.1h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z",
    table: "M3 5h18v14H3zM3 10h18M9 10v9M15 10v9",
    calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
    coin: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 9l4 4 4-4M12 13v5",
    chart: "M4 20V10M10 20V4M16 20v-8M22 20H2",
    pie: "M12 3a9 9 0 1 0 9 9h-9z",
    clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
    alert: "M12 4 2 20h20zM12 10v5M12 17.5v.5",
    check: "M4 12l5 5L20 6",
    arrow: "M4 12h15M13 6l6 6-6 6",
    doc: "M6 3h8l4 4v14H6zM14 3v5h4",
    list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
    users: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 3-5 6-5s6 2 6 5M17 11a3 3 0 1 0 0-6M16 15c3 0 5 2 5 5"
  };

  function icon(name) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "icon mx-ic");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", ICONS[name] || ICONS.doc);
    svg.appendChild(path);
    return svg;
  }

  // 环形：分段占比，中间压一个总数
  function donutBlock(d, l) {
    var box = el("div", "mx-donut-wrap");
    var ring = el("div", "mx-donut");
    var stops = [];
    var at = 0;
    (d.segments || []).forEach(function (s) {
      var color = s.tone === "b" ? "var(--muted)" : "var(--accent)";
      stops.push(color + " " + at + "% " + (at + s.pct) + "%");
      at += s.pct;
    });
    ring.style.background = "conic-gradient(" + stops.join(", ") + ")";
    var hole = el("div", "mx-donut-hole");
    if (d.center) hole.appendChild(el("b", null, d.center));
    if (d.centerLabel) hole.appendChild(el("span", null, pick(d.centerLabel, l)));
    ring.appendChild(hole);
    box.appendChild(ring);
    if (d.legend) {
      var lg = el("div", "mx-legend");
      d.legend.forEach(function (row) {
        var line = el("p", "mx-legend-row");
        line.appendChild(el("i", "swatch " + (row.tone === "b" ? "b" : "a")));
        line.appendChild(el("span", null, pick(row.label, l)));
        if (row.value) line.appendChild(el("b", null, row.value));
        lg.appendChild(line);
      });
      box.appendChild(lg);
    }
    if (d.caption) box.appendChild(el("p", "note", pick(d.caption, l)));
    return box;
  }

  // 堆叠条：一条里分几段，用来比构成
  function stackBlock(d, l) {
    var box = el("div", "mx-stack-wrap");
    var bar = el("div", "mx-stack");
    (d.segments || []).forEach(function (s) {
      var seg = el("i", s.tone === "b" ? "b" : "a");
      seg.style.width = Math.max(2, s.pct) + "%";
      seg.title = s.value || "";
      bar.appendChild(seg);
    });
    box.appendChild(bar);
    if (d.legend) {
      var lg = el("div", "mx-legend");
      d.legend.forEach(function (row) {
        var line = el("p", "mx-legend-row");
        line.appendChild(el("i", "swatch " + (row.tone === "b" ? "b" : "a")));
        line.appendChild(el("span", null, pick(row.label, l)));
        if (row.value) line.appendChild(el("b", null, row.value));
        lg.appendChild(line);
      });
      box.appendChild(lg);
    }
    if (d.caption) box.appendChild(el("p", "note", pick(d.caption, l)));
    return box;
  }

  function renderDetail(wrap, m, l) {
    (m.detail || []).forEach(function (sec) {
      var s = el("div", "mx-sec");
      var head = el("div", "mx-sechead");
      head.appendChild(el("span", "mx-num", sec.no));
      if (sec.ic) head.appendChild(icon(sec.ic));
      head.appendChild(el("h2", null, pick(sec.h, l)));
      s.appendChild(head);

      if (sec.type === "handbook" && m.handbook) {
        s.appendChild(el("blockquote", "mx-quote", pick(m.handbook.en, "en")));
        if (l === "zh") s.appendChild(el("p", "mx-quote-zh", pick(m.handbook.zh, l)));
        s.appendChild(el("p", "mx-source", pick(m.handbook.where, l)));
      }

      (sec.p || []).forEach(function (k) {
        s.appendChild(el("p", "prose", pick(k, l)));
      });

      if (sec.steps) {
        var ol = el("ol", "mx-steps");
        sec.steps.forEach(function (k) { ol.appendChild(el("li", null, pick(k, l))); });
        s.appendChild(ol);
      }

      if (sec.metrics) s.appendChild(metricRow(sec.metrics, l));

      (sec.charts || []).forEach(function (c) {
        s.appendChild(chartBlock(c, l));
      });

      if (sec.donut) s.appendChild(donutBlock(sec.donut, l));
      if (sec.stack) s.appendChild(stackBlock(sec.stack, l));

      if (sec.figure) {
        var fig = el("figure", "figure");
        var img = el("img");
        img.src = sec.figure.img;
        img.alt = pick(sec.figure.caption, l);
        img.loading = "lazy";
        img.decoding = "async";
        fig.appendChild(img);
        fig.appendChild(el("figcaption", null, pick(sec.figure.caption, l)));
        s.appendChild(fig);
      }

      if (sec.note) s.appendChild(el("p", "note", pick(sec.note, l)));
      if (sec.links) s.appendChild(detailLinks(sec.links, l));

      wrap.appendChild(s);
    });
  }

  function render() {
    var l = lang();
    var data = CE.missionDetail;
    if (!data) {
      showMissing(l);
      return;
    }

    var key = requestedId();
    if (!key) {
      showMissing(l);
      return;
    }
    var m = data[key];

    setCrumb(pick(m.title, l));
    document.title = pick(m.title, l) + " · CultivatED";

    var set = function (sel, txt) {
      var n = document.querySelector(sel);
      if (n) n.textContent = txt;
    };

    set("#m-code", m.tag === "MAIN" ? "MAIN MISSION" : "OPTIONAL MISSION · " + m.code);
    set("#m-title", pick(m.title, l));
    set("#crumb-name", pick(m.title, l));
    set("#m-sub", pick(m.subtitle, l));
    set("#m-lede", pick(m.lede, l));
    set("#m-badge", m.code);
    set("#m-who", m.who || "");

    var st = document.querySelector("#m-status");
    if (st) {
      st.textContent = m.status === "done" ? (l === "zh" ? "已完成" : "Done") : (l === "zh" ? "进行中" : "In progress");
      st.className = "status " + (m.status === "done" ? "is-done" : "is-wip");
    }

    // 正文：手册原文 / 理解 / 计划 / 成果
    var wrap = document.querySelector("#m-sections");
    if (wrap) {
      wrap.innerHTML = "";
      var addSec = function (num, titleKey, node) {
        var box = el("div", "mx-sec");
        var head = el("div", "mx-sechead");
        head.appendChild(el("span", "mx-num", num));
        head.appendChild(el("h2", null, pick(titleKey, l)));
        box.appendChild(head);
        box.appendChild(node);
        wrap.appendChild(box);
      };

      if (m.detail) {
        renderDetail(wrap, m, l);
      } else {
      if (m.handbook) {
        var hb = el("div");
        hb.appendChild(el("blockquote", "mx-quote", pick(m.handbook.en, "en")));
        hb.appendChild(el("p", "mx-quote-zh", pick(m.handbook.zh, l)));
        hb.appendChild(el("p", "mx-source", pick(m.handbook.where, l)));
        addSec("01", "k1260", hb);
      }

      if (m.understanding) {
        addSec("02", "k1261", el("p", "prose", pick(m.understanding, l)));
      }

      if (m.plan) {
        var pl = el("div");
        pl.appendChild(el("p", "prose", pick(m.plan.text, l)));
        if (m.plan.chart) {
          var ch = el("div", "mx-chart");
          var max = Math.max.apply(null, m.plan.chart.values);
          m.plan.chart.values.forEach(function (v, i) {
            var row = el("div", "mx-bar-row");
            row.appendChild(el("span", "mx-bar-lab", pick(m.plan.chart.categories[i], l)));
            var track = el("span", "mx-bar-track");
            var fill = el("span", "mx-bar-fill");
            fill.style.width = (max ? Math.round((v / max) * 100) : 0) + "%";
            track.appendChild(fill);
            row.appendChild(track);
            row.appendChild(el("span", "mx-bar-val", String(v)));
            ch.appendChild(row);
          });
          if (m.plan.chart.caption) ch.appendChild(el("p", "mx-figcap", pick(m.plan.chart.caption, l)));
          pl.appendChild(ch);
        }
        if (m.plan.steps) {
          var ol = el("ol", "mx-steps");
          m.plan.steps.forEach(function (k) { ol.appendChild(el("li", null, pick(k, l))); });
          pl.appendChild(ol);
        }
        addSec("03", "k1262", pl);
      }

      if (m.results) {
        var rs = el("div");
        rs.appendChild(el("p", "prose", pick(m.results.note, l)));
        var lk = el("div", "mx-links");
        (m.results.links || []).forEach(function (x) {
          var a = el("a", "act", pick(x.label, l));
          a.href = x.href;
          lk.appendChild(a);
        });
        rs.appendChild(lk);
        addSec("04", "k1263", rs);
      }

      if (!m.handbook) {
        (m.sections || []).forEach(function (s) {
          var box = el("div", "mx-sec");
          box.appendChild(el("h2", null, pick(s.h, l)));
          box.appendChild(el("p", null, pick(s.p, l)));
          wrap.appendChild(box);
        });
      }
      }
    }

    // 成果
    var outWrap = document.querySelector("#m-outputs-wrap");
    var grid = document.querySelector("#m-outputs");
    if (outWrap && grid) {
      grid.innerHTML = "";
      var outs = (m.detail && !m.outputsAfterDetail) ? [] : (m.outputs || []);
      if (outs.length) {
        outWrap.hidden = false;
        if (m.outputNote) {
          var note = el("p", "mx-outnote", pick(m.outputNote, l));
          outWrap.insertBefore(note, grid);
        }
        outs.forEach(function (o) {
          var fig = el("figure", "mx-fig");
          var img = el("img");
          img.src = o.img;
          img.alt = pick(o.caption, l);
          img.loading = "lazy";
          img.decoding = "async";
          fig.appendChild(img);
          var cap = el("figcaption", null, pick(o.caption, l));
          fig.appendChild(cap);
          grid.appendChild(fig);
        });
      } else {
        outWrap.hidden = false;
        grid.innerHTML = "";
        grid.appendChild(el("p", "mx-empty", l === "zh"
          ? "成品还没整理出来。数据出来后会补在这一块，不留空图占位。"
          : "Outputs are not ready yet. When the data lands it will go here. No placeholder graphics."));
        grid.style.display = "block";
      }
    }

    // 外部链接
    var links = document.querySelector("#m-links");
    if (links) {
      links.innerHTML = "";
      (m.links || []).forEach(function (lk) {
        var a = el("a", "act", pick(lk.label, l));
        a.href = lk.href;
        links.appendChild(a);
      });
    }

    // 图表是渲染后才进 DOM 的，让动效脚本重新扫一遍，条形才会长出来
    if (window.CE_MOTION && typeof window.CE_MOTION.rescan === "function") {
      window.CE_MOTION.rescan();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }

  document.addEventListener("ce:langchange", render);
})();
