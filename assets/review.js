/* CultivatED · 作品评论与 issue
   老师登录后可在任一作品上写评论，或提一条 issue（issue 会落到该作品自己的 GitHub 仓库）。
   评论公开可见；issue 归档在 GitHub，作品页只做展示与入口。 */
(function () {
  "use strict";

  var cache = {};
  var active = null;

  function t(key) {
    var i = window.CE && window.CE.i18n;
    return i ? i.t(key) : key;
  }
  function canWrite() {
    var s = auth() && auth().state();
    return Boolean(s && (s.role === "teacher" || s.role === "admin"));
  }

  /* 游客没有 session token 时不发请求：本站只部署在 GitHub Pages（没有 /api 后端），
     这两个接口对游客必然读不到，一预取就会在每个有作品卡的页面页首插一条误报。
     这里直接返回「读不到」的占位数据（卡上照旧显示「—」），可见内容与以前一致；
     已登录老师真失败仍然走下面的 catch 提示，兜底不削。 */
  function canReachApi() {
    var a = auth();
    return Boolean(a && typeof a.token === "function" && a.token());
  }

  async function load(work) {
    var a = auth();
    if (!a) return null;
    if (!canReachApi()) {
      return { work: work, comments: [], issues: [], commentsFailed: true, issuesFailed: true };
    }
    var out = { work: work, comments: [], issues: [] };
    try {
      var c = await a.request("/api/comments?work=" + encodeURIComponent(work));
      out.comments = (c && c.items) || [];
    } catch (e) { out.commentsFailed = true; if (window.CE && window.CE.dataNote) window.CE.dataNote(); }
    try {
      var i = await a.request("/api/work-issues?work=" + encodeURIComponent(work));
      out.issues = (i && i.items) || [];
      out.repo = i && i.owner && i.repo ? i.owner + "/" + i.repo : null;
    } catch (e) { out.issuesFailed = true; if (window.CE && window.CE.dataNote) window.CE.dataNote(); }
    cache[work] = { data: out, at: Date.now() };
    return out;
  }

  /* ---------- 卡上的状态条 ---------- */
  function barHtml(data) {
    var comments = data ? data.comments.length : 0;
    var issues = data ? data.issues.length : 0;
    var open = data ? data.issues.filter(function (i) { return i.state === "open"; }).length : 0;
    var bits = [];
    /* 读不到就不报数字：显示成 0 会让读者以为真的没人评论（票 04） */
    var commentsText = data && data.commentsFailed ? "—" : comments;
    bits.push('<span class="ce-chip">' + t("review.comments") + " <b>" + commentsText + "</b></span>");
    if (issues && !(data && data.issuesFailed)) {
      bits.push('<span class="ce-chip is-issue">' + t("review.issues") + " <b>" + open + "</b>" + (issues !== open ? "/" + issues : "") + "</span>");
    }
    if (canWrite()) {
      bits.push('<span class="ce-chip is-cta">' + t("review.cta") + "</span>");
    }
    return '<button class="ce-bar" type="button" data-ce-open>' + bits.join("") + "</button>";
  }

  function decorate(root) {
    var slots = (root || document).querySelectorAll(".work-review[data-slug]");
    slots.forEach(function (slot) {
      if (slot.dataset.ceBound) return;
      slot.dataset.ceBound = "1";
      var work = slot.getAttribute("data-slug");
      var title = slot.getAttribute("data-title") || work;
      slot.innerHTML = barHtml(null);
      slot.addEventListener("click", function (ev) {
        var btn = ev.target.closest("[data-ce-open]");
        if (!btn) return;
        ev.preventDefault();
        ev.stopPropagation();
        openDrawer(work, title);
      });
      load(work).then(function (data) {
        if (data && slot.isConnected) slot.innerHTML = barHtml(data);
      });
    });
  }

  /* ---------- 抽屉 ---------- */
  function drawer() {
    var el = document.querySelector(".ce-drawer");
    if (el) return el;
    el = document.createElement("div");
    el.className = "ce-drawer";
    el.hidden = true;
    el.innerHTML =
      '<div class="ce-drawer-scrim" data-ce-close></div>' +
      '<aside class="ce-drawer-panel" role="dialog" aria-modal="true" aria-label="作品评论">' +
      '<header class="ce-drawer-head">' +
      '<div><small>' + t("review.kicker") + '</small><h2 class="ce-drawer-title"></h2></div>' +
      '<button class="ce-drawer-x" type="button" data-ce-close aria-label="Close">×</button>' +
      "</header>" +
      '<div class="ce-tabs" role="tablist">' +
      '<button class="ce-tab is-on" type="button" data-tab="comments" role="tab">' + t("review.comments") + "</button>" +
      '<button class="ce-tab" type="button" data-tab="issues" role="tab">' + t("review.issues") + "</button>" +
      "</div>" +
      '<div class="ce-pane" data-pane="comments"></div>' +
      '<div class="ce-pane" data-pane="issues" hidden></div>' +
      '<div class="ce-compose"></div>' +
      "</aside>";
    document.body.appendChild(el);
    el.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-ce-close]")) closeDrawer();
    });
    el.querySelectorAll("[data-tab]").forEach(function (tab) {
      tab.addEventListener("click", function () { switchTab(tab.getAttribute("data-tab")); });
    });
    return el;
  }

  function switchTab(name) {
    var el = drawer();
    el.querySelectorAll("[data-tab]").forEach(function (t) {
      t.classList.toggle("is-on", t.getAttribute("data-tab") === name);
    });
    el.querySelectorAll("[data-pane]").forEach(function (p) {
      p.hidden = p.getAttribute("data-pane") !== name;
    });
  }

  async function openDrawer(work, title) {
    active = { work: work, title: title };
    var el = drawer();
    el.hidden = false;
    document.body.classList.add("ce-locked");
    el.querySelector(".ce-drawer-title").textContent = title;
    switchTab("comments");
    paintBody(cache[work] ? cache[work].data : null, true);
    var fresh = await load(work);
    if (active && active.work === work) paintBody(fresh, false);
  }

  function closeDrawer() {
    var el = document.querySelector(".ce-drawer");
    if (el) el.hidden = true;
    document.body.classList.remove("ce-locked");
    active = null;
  }

  function paintBody(data, loading) {
    var el = drawer();
    var comments = (data && data.comments) || [];
    var issues = (data && data.issues) || [];

    el.querySelector('[data-pane="comments"]').innerHTML = loading && !comments.length
      ? '<p class="ce-empty">' + t("admin.loading") + "</p>"
      : comments.length
        ? comments.map(commentHtml).join("")
        : '<p class="ce-empty">' + t("review.empty.comments") + "</p>";

    el.querySelector('[data-pane="issues"]').innerHTML = loading && !issues.length
      ? '<p class="ce-empty">' + t("admin.loading") + "</p>"
      : (issues.length
        ? issues.map(issueHtml).join("")
        : '<p class="ce-empty">' + t("review.empty.issues") + "</p>") +
        (data && data.repo
          ? '<p class="ce-repo">' + t("review.repo") + '<a href="https://github.com/' + esc(data.repo) + '/issues" target="_blank" rel="noopener">' + esc(data.repo) + " ↗</a></p>"
          : "");

    paintCompose();
  }

  function commentHtml(c) {
    var i18n = window.CE && window.CE.i18n;
    var role = i18n ? i18n.roleLabel(c.role) : c.role;
    return '<article class="ce-note">' +
      '<div class="ce-note-head"><b>' + esc(c.name) + "</b>" +
      '<span class="acct-badge ' + esc(c.role) + '">' + esc(role) + "</span>" +
      "<time>" + when(c.createdAt) + "</time></div>" +
      '<p>' + esc(c.text) + "</p></article>";
  }

  function issueHtml(i) {
    return '<article class="ce-note">' +
      '<div class="ce-note-head"><b>#' + esc(i.number) + " " + esc(i.title) + "</b>" +
      '<span class="ce-state ' + esc(i.state) + '">' + (i.state === "open" ? t("review.state.open") : t("review.state.closed")) + "</span></div>" +
      '<p><a href="' + esc(i.url) + '" target="_blank" rel="noopener">' + t("review.open.github") + "</a></p>" +
      "</article>";
  }

  function paintCompose() {
    var el = drawer();
    var box = el.querySelector(".ce-compose");
    if (!canWrite()) {
      box.innerHTML = '<p class="ce-gate">' + t("review.gate") +
        ' <button type="button" class="ce-link" data-ce-login>' + t("review.gate.btn") + "</button></p>";
      var btn = box.querySelector("[data-ce-login]");
      if (btn) btn.addEventListener("click", function () {
        if (auth() && auth().openLogin) auth().openLogin();
      });
      return;
    }
    if (box.dataset.built) return;
    box.dataset.built = "1";
    box.innerHTML =
      '<div class="ce-seg" role="group">' +
      '<button type="button" class="is-on" data-kind="comment">' + t("review.seg.comment") + "</button>" +
      '<button type="button" data-kind="issue">' + t("review.seg.issue") + "</button>" +
      "</div>" +
      '<input class="ce-input ce-issue-title" type="text" placeholder="' + t("review.issue.title.ph") + '" maxlength="120" hidden>' +
      '<textarea class="ce-textarea" rows="3" maxlength="2000" placeholder="' + t("review.text.ph.comment") + '"></textarea>' +
      '<div class="ce-compose-foot">' +
      '<label class="ce-issue-flag" hidden><input type="checkbox" class="ce-flag"> ' + t("review.issues") + "</label>" +
      '<button type="button" class="ce-submit" data-ce-send>' + t("review.send") + "</button>" +
      "</div>" +
      '<p class="ce-msg" role="status"></p>';

    var kind = "comment";
    var titleEl = box.querySelector(".ce-issue-title");
    var flagLabel = box.querySelector(".ce-issue-flag");
    box.querySelectorAll("[data-kind]").forEach(function (b) {
      b.addEventListener("click", function () {
        kind = b.getAttribute("data-kind");
        box.querySelectorAll("[data-kind]").forEach(function (x) { x.classList.toggle("is-on", x === b); });
        titleEl.hidden = kind !== "issue";
        flagLabel.hidden = true;
        box.querySelector(".ce-textarea").placeholder =
          kind === "issue" ? t("review.text.ph.issue") : t("review.text.ph.comment");
      });
    });

    box.querySelector("[data-ce-send]").addEventListener("click", async function () {
      var send = box.querySelector("[data-ce-send]");
      var msg = box.querySelector(".ce-msg");
      var text = box.querySelector(".ce-textarea").value.trim();
      var title = titleEl.value.trim();
      if (!text && !title) {
        msg.textContent = t("review.msg.empty");
        msg.className = "ce-msg is-bad";
        return;
      }
      send.disabled = true;
      msg.textContent = t("review.msg.busy");
      msg.className = "ce-msg";
      try {
        var a = auth();
        if (kind === "comment") {
          await a.request("/api/comments", { method: "POST", body: { work: active.work, text: text } });
        } else {
          if (!title) throw new Error(t("review.msg.needTitle"));
          await a.request("/api/work-issues", {
            method: "POST",
            body: { work: active.work, workTitle: active.title, title: title, text: text }
          });
        }
        box.querySelector(".ce-textarea").value = "";
        titleEl.value = "";
        msg.textContent = kind === "comment" ? t("review.msg.comment") : t("review.msg.issue");
        var fresh = await load(active.work);
        paintBody(fresh, false);
        refreshBars(active.work, fresh);
      } catch (e) {
        msg.textContent = e.message || t("review.msg.fail");
        msg.className = "ce-msg is-bad";
      }
      send.disabled = false;
    });
  }

  function refreshBars(work, data) {
    document.querySelectorAll('.work-review[data-slug="' + work + '"]').forEach(function (slot) {
      slot.innerHTML = barHtml(data);
    });
  }

  /* 切换语言后重建抽屉骨架（页签、标题这些只在打开时生成过一次） */
  function relang() {
    var el = document.querySelector(".ce-drawer");
    if (!el || !active) return;
    var tabEl = el.querySelector(".ce-tab.is-on");
    var tab = tabEl ? tabEl.getAttribute("data-tab") : "comments";
    el.remove();
    var fresh = drawer();
    fresh.hidden = false;
    document.body.classList.add("ce-locked");
    fresh.querySelector(".ce-drawer-title").textContent = active.title;
    switchTab(tab);
    paintBody(cache[active.work] ? cache[active.work].data : null, false);
  }

  function currentLang() {
    var i = window.CE && window.CE.i18n;
    return i ? i.lang() : "zh";
  }
  function boot() {
    if (!auth()) return;
    var lastLang = currentLang();
    decorate(document);
    document.addEventListener("ce:works-painted", function (ev) { decorate(ev.target || document); });
    auth().onChange(function () {
      var now = currentLang();
      if (now !== lastLang) {
        lastLang = now;
        relang(); // 抽屉先按新语言重建，再刷新卡片与撰写区
      }
      decorate(document);
      Object.keys(cache).forEach(function (w) { refreshBars(w, cache[w].data); });
      if (active) paintCompose();
    });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeDrawer(); });
  }

  window.CE = window.CE || {};
  window.CE.review = { decorate: decorate, open: openDrawer };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
