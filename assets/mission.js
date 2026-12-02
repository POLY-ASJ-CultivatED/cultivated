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

  function id() {
    var m = (location.search.match(/[?&]m=([\w-]+)/) || [])[1];
    return m && CE.missionDetail[m] ? m : "m9";
  }

  function render() {
    var data = CE.missionDetail;
    if (!data) return;

    var key = id();
    var m = data[key];
    var l = lang();

    document.title = pick(m.title, l) + " · CultivatED";

    var set = function (sel, txt) {
      var n = document.querySelector(sel);
      if (n) n.textContent = txt;
    };

    set("#m-code", m.tag === "MAIN" ? "MAIN MISSION" : "OPTIONAL MISSION · " + m.code);
    set("#m-title", pick(m.title, l));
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

    // 成果
    var outWrap = document.querySelector("#m-outputs-wrap");
    var grid = document.querySelector("#m-outputs");
    if (outWrap && grid) {
      grid.innerHTML = "";
      var outs = m.outputs || [];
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
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }

  document.addEventListener("ce:langchange", render);
})();
