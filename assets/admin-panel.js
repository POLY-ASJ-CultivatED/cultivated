/* CultivatED · 内嵌站长后台
   站内作品：撤下 / 恢复（改的是后端的撤下名单，不动 data.js）
   组员上传：隐藏 / 显示 / 删除（沿用原有 /api/admin/*） */
(function () {
  "use strict";

  var root;
  var data = { removed: [], uploads: [], loading: true, error: "" };

  function auth() { return window.CE && window.CE.auth; }
  function t(key) {
    var i = window.CE && window.CE.i18n;
    return i ? i.t(key) : key;
  }
  function applyStatic() {
    var eyebrow = document.querySelector(".ce-admin-eyebrow");
    var heading = document.querySelector(".ce-admin-head h1");
    var lead = document.querySelector(".ce-admin-lead");
    if (eyebrow) eyebrow.textContent = t("admin.eyebrow");
    if (heading) heading.textContent = t("admin.title");
    if (lead) lead.textContent = t("admin.lead");
    document.title = t("admin.title") + " · CultivatED";
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function label(v) {
    var C=window.CE_CONTENT||{}; if (typeof v === "string" && C[v]) return C[v][window.CE_LANG||"en"]||C[v].en||""; if (v && typeof v === "object") return v.zh || v.en || "";
    return String(v == null ? "" : v);
  }
  function when(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
  }
  function size(n) {
    if (!n) return "";
    return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.round(n / 1024) + " KB";
  }

  function siteWorks() {
    var D = window.CE_DATA || {};
    return (D.works || []).map(function (w, i) {
      return { slug: w.slug || "w-" + i, title: label(w.title), status: w.status || "todo" };
    });
  }

  async function load() {
    var a = auth();
    data.error = "";
    try {
      var removed = await a.request("/api/site-works");
      data.removed = (removed && removed.removed) || [];
    } catch (e) {
      data.error = t("admin.err.removed") + (e.message || e);
    }
    try {
      var list = await a.request("/api/admin/list");
      data.uploads = (list && list.items) || [];
    } catch (e) {
      data.error = (data.error ? data.error + " · " : "") + t("admin.err.uploads") + (e.message || e);
    }
    data.loading = false;
    paint();
  }

  function gate() {
    return '<section class="ce-admin-gate">' +
      "<h2>" + t("admin.gate.title") + "</h2>" +
      "<p>" + t("admin.gate.body") + "</p>" +
      '<button type="button" class="ce-submit" data-ce-login>' + t("admin.gate.btn") + "</button>" +
      "</section>";
  }

  function worksSection() {
    var removed = new Set(data.removed);
    var all = siteWorks();
    var pending = all.filter(function (w) { return w.status !== "done" && !removed.has(w.slug); });
    var rows = all.map(function (w) {
      var off = removed.has(w.slug);
      var tag = off ? t("admin.off") : w.status === "done" ? t("admin.on") : t("admin.unfinished");
      return '<div class="ce-admin-row' + (off ? " is-off" : "") + '">' +
        '<div class="ce-admin-main"><b>' + esc(w.title) + "</b><small>" + t("admin.slug") + esc(w.slug) + "</small></div>" +
        '<span class="ce-admin-tag' + (off ? " is-off" : w.status === "done" ? "" : " is-wip") + '">' + tag + "</span>" +
        '<button type="button" class="ce-admin-btn' + (off ? "" : " is-danger") + '" data-work="' + esc(w.slug) +
        '" data-removed="' + (off ? "0" : "1") + '">' + (off ? t("admin.restore") : t("admin.remove")) + "</button>" +
        "</div>";
    }).join("");

    var bulk = pending.length
      ? '<button type="button" class="ce-admin-btn is-danger" data-bulk="unfinished">' +
        t("admin.bulk.unfinished").replace("{n}", String(pending.length)) + "</button>"
      : '<span class="ce-admin-hint">' + t("admin.bulk.none") + "</span>";

    return '<section class="ce-admin-block"><header><h2>' + t("admin.works.title") + "</h2>" +
      "<p>" + t("admin.works.desc") + "</p></header>" +
      '<div class="ce-admin-tools">' + bulk + "</div>" +
      '<div class="ce-admin-list">' + (rows || '<p class="ce-empty">' + t("admin.empty.works") + "</p>") + "</div></section>";
  }

  function uploadsSection() {
    if (!data.uploads.length) {
      return '<section class="ce-admin-block"><header><h2>' + t("admin.uploads.title") + "</h2>" +
        "<p>" + t("admin.uploads.desc") + "</p></header>" +
        '<p class="ce-empty">' + t("admin.empty.uploads") + "</p></section>";
    }
    var rows = data.uploads.map(function (it) {
      return '<div class="ce-admin-row' + (it.hidden ? " is-off" : "") + '">' +
        '<div class="ce-admin-main"><b>' + esc(it.title || it.id) + "</b>" +
        "<small>" + esc(it.by || "—") + " · " + esc(when(it.at)) + " · " + esc(it.kind || "") +
        (it.size ? " · " + esc(size(it.size)) : "") + "</small></div>" +
        '<span class="ce-admin-tag' + (it.hidden ? " is-off" : "") + '">' + (it.hidden ? t("admin.hiddenTag") : t("admin.on")) + "</span>" +
        (it.url ? '<a class="ce-admin-link" href="' + esc(it.url) + '" target="_blank" rel="noopener">' + t("admin.view") + "</a>" : "") +
        '<button type="button" class="ce-admin-btn" data-upload="' + esc(it.id) + '" data-act="' + (it.hidden ? "unhide" : "hide") + '">' +
        (it.hidden ? t("admin.show") : t("admin.hide")) + "</button>" +
        '<button type="button" class="ce-admin-btn is-danger" data-upload="' + esc(it.id) + '" data-act="delete">' + t("admin.delete") + "</button>" +
        "</div>";
    }).join("");
    return '<section class="ce-admin-block"><header><h2>' + t("admin.uploads.title") + "</h2>" +
      "<p>" + t("admin.uploads.desc") + "</p></header>" +
      '<div class="ce-admin-list">' + rows + "</div></section>";
  }

  function paint() {
    if (!root) return;
    applyStatic();
    var state = auth().state();
    if (state.role !== "admin") {
      root.innerHTML = gate();
      var btn = root.querySelector("[data-ce-login]");
      if (btn) btn.addEventListener("click", function () { auth().openLogin(); });
      return;
    }
    if (data.loading) {
      root.innerHTML = '<p class="ce-empty">' + t("admin.loading") + "</p>";
      return;
    }
    root.innerHTML =
      (data.error ? '<p class="ce-msg is-bad">' + esc(data.error) + "</p>" : "") +
      worksSection() + uploadsSection();

    root.querySelectorAll("[data-work]").forEach(function (b) {
      b.addEventListener("click", function () { toggleWork(b); });
    });
    root.querySelectorAll("[data-upload]").forEach(function (b) {
      b.addEventListener("click", function () { actUpload(b); });
    });
    var bulkBtn = root.querySelector("[data-bulk]");
    if (bulkBtn) bulkBtn.addEventListener("click", bulkRemove);
  }

  /* 一次性撤下所有 status 不是 done 的作品（可逐个恢复） */
  async function bulkRemove(ev) {
    var btn = ev.currentTarget;
    var removed = new Set(data.removed);
    var pending = siteWorks().filter(function (w) { return w.status !== "done" && !removed.has(w.slug); });
    if (!pending.length) return;
    btn.disabled = true;
    btn.textContent = t("admin.bulk.busy");
    for (var i = 0; i < pending.length; i++) {
      try {
        var out = await auth().request("/api/site-works", {
          method: "POST",
          body: { work: pending[i].slug, removed: true }
        });
        data.removed = (out && out.removedList) || data.removed;
      } catch (e) {
        alert(e.message || t("review.msg.fail"));
        break;
      }
    }
    paint();
    if (window.CE.works && window.CE.works.reload) window.CE.works.reload();
  }

  async function toggleWork(btn) {
    var slug = btn.getAttribute("data-work");
    var removed = btn.getAttribute("data-removed") === "1";
    btn.disabled = true;
    try {
      var out = await auth().request("/api/site-works", {
        method: "POST",
        body: { work: slug, removed: removed }
      });
      data.removed = (out && out.removedList) || data.removed;
      paint();
      if (window.CE.works && window.CE.works.reload) window.CE.works.reload();
    } catch (e) {
      btn.disabled = false;
      alert(e.message || "操作失败");
    }
  }

  async function actUpload(btn) {
    var id = btn.getAttribute("data-upload");
    var action = btn.getAttribute("data-act");
    if (action === "delete" && !confirm(t("admin.confirm.delete"))) return;
    btn.disabled = true;
    try {
      await auth().request("/api/admin/act", { method: "POST", body: { id: id, action: action } });
      await load();
    } catch (e) {
      btn.disabled = false;
      alert(e.message || "操作失败");
    }
  }

  function boot() {
    root = document.getElementById("admin-root");
    if (!auth()) {
      root.innerHTML = '<p class="ce-empty">登录组件没加载成功，请刷新页面。</p>';
      return;
    }
    paint();
    auth().onChange(function (state) {
      paint();
      if (state.role === "admin") load();
    });
    if (auth().state().role === "admin") load();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
