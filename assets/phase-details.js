/* 阶段页下半屏：把四个任务的做法与记录直接铺开。
   数据来自 CE.missionDetail；有 detail 的任务用完整版（分节＋数字卡＋图表＋证据图），
   没有的走原来的四段结构。切语言时整体重渲染，不重建页面。 */
(function () {
  "use strict";

  var ORDER = ["l3", "m9", "m10", "m14"];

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

  function statusWord(m, l) {
    var zh = l === "zh";
    if (m.status === "done") return zh ? "已完成" : "Done";
    return zh ? "进行中" : "In progress";
  }

  function secHead(no, title) {
    var head = el("div", "mx-sechead");
    head.appendChild(el("span", "mx-num", no));
    head.appendChild(el("h2", null, title));
    return head;
  }

  // 数字卡：四张并排，手机上两列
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

  // 条形图：灰的是对照组，陶土色是本组；数值在标签里，不另加图注条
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

  function figureBlock(fig, l) {
    var node = el("figure", "figure");
    var img = el("img");
    img.src = fig.img;
    img.alt = pick(fig.caption, l);
    img.loading = "lazy";
    img.decoding = "async";
    node.appendChild(img);
    node.appendChild(el("figcaption", null, pick(fig.caption, l)));
    return node;
  }

  function linksBlock(links, l) {
    var wrap = el("div", "mx-links");
    (links || []).forEach(function (x) {
      var a = el("a", "act", pick(x.label, l));
      a.href = x.href;
      wrap.appendChild(a);
    });
    return wrap;
  }

  // 完整版：01 原文 / ② 理解 / ③ 做法 / ④ 数据 / ⑤ 变化 / ⑥ 一天 / ⑦ 未定 / ⑧ 接下来
  function renderDetail(m, l) {
    var box = el("div", "pd-body");
    (m.detail || []).forEach(function (sec) {
      var s = el("div", "mx-sec");
      s.appendChild(secHead(sec.no, pick(sec.h, l)));

      if (sec.type === "handbook" && m.handbook) {
        s.appendChild(el("blockquote", "mx-quote", pick(m.handbook.en, "en")));
        // 手册原文本身是英文，英文页不再重复一行；中文页才补译文
        if (l === "zh") s.appendChild(el("p", "mx-quote-zh", pick(m.handbook.zh, l)));
        s.appendChild(el("p", "mx-source", pick(m.handbook.where, l)));
      }

      (sec.p || []).forEach(function (k) {
        s.appendChild(el("p", "prose", pick(k, l)));
      });

      if (sec.steps) {
        var ol = el("ol", "mx-steps");
        (sec.steps || []).forEach(function (k) {
          ol.appendChild(el("li", null, pick(k, l)));
        });
        s.appendChild(ol);
      }

      if (sec.metrics) s.appendChild(metricRow(sec.metrics, l));

      (sec.charts || []).forEach(function (c) {
        s.appendChild(chartBlock(c, l));
      });

      if (sec.figure) s.appendChild(figureBlock(sec.figure, l));

      if (sec.note) s.appendChild(el("p", "note", pick(sec.note, l)));

      if (sec.links) s.appendChild(linksBlock(sec.links, l));

      box.appendChild(s);
    });
    return box;
  }

  // 旧四段：手头还没写完整版的任务用这个，不缺内容
  function renderLegacy(m, l) {
    var box = el("div", "pd-body");

    if (m.handbook) {
      var s1 = el("div", "mx-sec");
      s1.appendChild(secHead("01", pick("k1260", l)));
      s1.appendChild(el("blockquote", "mx-quote", pick(m.handbook.en, "en")));
      if (l === "zh") s1.appendChild(el("p", "mx-quote-zh", pick(m.handbook.zh, l)));
      s1.appendChild(el("p", "mx-source", pick(m.handbook.where, l)));
      box.appendChild(s1);
    }

    if (m.understanding) {
      var s2 = el("div", "mx-sec");
      s2.appendChild(secHead("02", pick("k1261", l)));
      s2.appendChild(el("p", "prose", pick(m.understanding, l)));
      box.appendChild(s2);
    }

    if (m.plan) {
      var s3 = el("div", "mx-sec");
      s3.appendChild(secHead("03", pick("k1262", l)));
      s3.appendChild(el("p", "prose", pick(m.plan.text, l)));
      if (m.plan.chart) {
        var c = {};
        var max = Math.max.apply(null, m.plan.chart.values);
        c.rows = m.plan.chart.values.map(function (v, i) {
          return {
            label: m.plan.chart.categories[i],
            val: String(v),
            pct: max ? Math.round((v / max) * 100) : 0,
            ghost: i === 0
          };
        });
        c.caption = m.plan.chart.caption;
        s3.appendChild(chartBlock(c, l));
      }
      if (m.plan.steps) {
        var ol = el("ol", "mx-steps");
        m.plan.steps.forEach(function (k) { ol.appendChild(el("li", null, pick(k, l))); });
        s3.appendChild(ol);
      }
      box.appendChild(s3);
    }

    if (m.results) {
      var s4 = el("div", "mx-sec");
      s4.appendChild(secHead("04", pick("k1263", l)));
      s4.appendChild(el("p", "prose", pick(m.results.note, l)));
      if (m.results.links) s4.appendChild(linksBlock(m.results.links, l));
      box.appendChild(s4);
    }

    return box;
  }

  function renderOutputs(m, l) {
    var outs = m.outputs || [];
    if (!outs.length) return null;
    var grid = el("div", "pd-outs");
    outs.forEach(function (o) {
      var fig = el("figure", "mx-fig");
      var img = el("img");
      img.src = o.img;
      img.alt = pick(o.caption, l);
      img.loading = "lazy";
      img.decoding = "async";
      fig.appendChild(img);
      fig.appendChild(el("figcaption", null, pick(o.caption, l)));
      grid.appendChild(fig);
    });
    return grid;
  }

  function render() {
    var host = document.getElementById("phase-details");
    if (!host) return;
    var data = (window.CE || {}).missionDetail;
    if (!data) return;

    var l = lang();
    host.innerHTML = "";

    ORDER.forEach(function (id) {
      var m = data[id];
      if (!m) return;
      var art = el("article", "pd-mission");
      art.id = "m-" + id;

      var head = el("div", "pd-head");
      head.appendChild(el("span", "pd-code", m.tag === "MAIN" ? (l === "zh" ? "主任务" : "Main") : (l === "zh" ? "可选任务" : "Optional")));
      head.appendChild(el("h2", null, pick(m.title, l)));
      head.appendChild(el("span", "pd-who", m.who || ""));
      var st = el("span", "status " + (m.status === "done" ? "is-done" : "is-wip"), statusWord(m, l));
      head.appendChild(st);
      art.appendChild(head);

      if (m.lede) art.appendChild(el("p", "pd-lede", pick(m.lede, l)));

      art.appendChild(m.detail ? renderDetail(m, l) : renderLegacy(m, l));

      // 完整版里证据图已经放在各节，就不再重复铺成品墙；
      // 过程照片本身就是核心证据的任务（M9）用 outputsAfterDetail 保留
      if (!m.detail || m.outputsAfterDetail) {
        var outs = renderOutputs(m, l);
        if (outs) art.appendChild(outs);
      }

      host.appendChild(art);
    });

    // 从别的页面跳过来带 #m-xx 时，等详情渲染完再滚一次
    if (location.hash) {
      var target = document.querySelector(location.hash);
      if (target) target.scrollIntoView();
    }
  }

  // 阶段页有 <base href="../">，裸片段链接会被解析到上一层目录；
  // 卡片链接已写成全路径，这里再拦一次：同一页的锚点直接平滑滚过去，不整页刷新。
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest('a[href*="#m-"]') : null;
    if (!a) return;
    var target;
    try { target = new URL(a.getAttribute("href"), document.baseURI); } catch (err) { return; }
    if (target.pathname !== location.pathname) return;
    var node = document.getElementById(target.hash.slice(1));
    if (!node) return;
    e.preventDefault();
    node.scrollIntoView({ behavior: "smooth" });
    if (history.replaceState) history.replaceState(null, "", target.href);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }

  document.addEventListener("ce:langchange", render);
})();
