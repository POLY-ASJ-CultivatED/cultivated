(function () {
  var rail = document.querySelector("[data-story-rail]");
  if (!rail) return;
  var steps = Array.prototype.slice.call(document.querySelectorAll("[data-story-step]"));
  if (!steps.length) return;

  var currentLang = (document.documentElement.lang || "").indexOf("zh") === 0 ? "zh" : "en";
  var currentStep = null;
  var items = [];
  var fill = null;
  var pct = null;
  var max = 0;
  var stepTops = [];
  var activationLine = 0;
  var frame = 0;
  var holdActive = false;
  /* 点过 tab 后的一段时间内锁住高亮，别让平滑滚动途中的 scroll 事件把高亮抢回去 */
  var lockUntil = 0;
  var lockMax = 0;
  var reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduce = !!(reduceMQ && reduceMQ.matches);
  var canScrollTimeline = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()"));
  var pageHref = window.location.href.split("#")[0];

  function labelOf(el, lang) {
    var h = el.querySelector("h2");
    if (h) {
      var keyEl = h.querySelector("[data-i18n]") || h;
      var key = keyEl.getAttribute("data-i18n");
      var C = window.CE_CONTENT || {};
      if (key && C[key]) {
        var v = C[key][lang] || C[key].en || C[key].zh || "";
        if (v) return String(v).replace(/\s+/g, " ").trim();
      }
      var label = h.getAttribute(lang === "zh" ? "data-zh" : "data-en");
      if (label) return label.replace(/\s+/g, " ").trim();
      if (key) return keyEl.textContent.replace(/\s+/g, " ").trim();
    }
    return (el.getAttribute("data-step-label") || (h ? h.textContent : el.textContent) || "").replace(/\s+/g, " ").trim();
  }

  function wireActive() {
    items.forEach(function (li, i) {
      var a = li.querySelector("a");
      a.addEventListener("click", function (e) {
        /* 平滑滚动途中会依次经过中间的节，高亮倒退成 03→01→02（实测）。
           抄 toc-rail.js 的 lockUntil 做法：点击后先锁住目标高亮，滚动途中不响应 scroll */
        lockUntil = Date.now() + 900;
        lockMax = Date.now() + 2000;
        activate(steps[i], true);
        var sec = steps[i];
        if (!sec || !sec.id) return;
        /* 落点自己算：motion.css:247 的 scroll-padding-top 与 [id] 的 scroll-margin-top
           是同一个 calc，且 motion.css 在 style.css 之后加载 → 原生锚点落点 = 2×偏移
           （实测 sec3Top=290，应为 145）。CSS 归另一个 agent；scrollTo 不受
           scroll-padding-top 影响，按目标元素自己的 scroll-margin-top 滚即可落到位。 */
        e.preventDefault();
        var off = parseFloat(getComputedStyle(sec).scrollMarginTop) || 0;
        if (!(off > 0)) {
          var cs = getComputedStyle(document.documentElement);
          off = (parseFloat(cs.getPropertyValue("--head-h")) || 60) +
                (parseFloat(cs.getPropertyValue("--rail-h")) || 0) +
                (parseFloat(cs.getPropertyValue("--fade-h")) || 20) + 16;
        }
        var top = sec.getBoundingClientRect().top +
          (window.pageYOffset || document.documentElement.scrollTop || 0) - off;
        window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
        var sec = a.getAttribute("href") && document.querySelector(a.getAttribute("href"));
        if (sec && !reduce) {
          sec.classList.add("is-anchor-hit");
          setTimeout(function () { sec.classList.remove("is-anchor-hit"); }, 900);
        }
        try { history.pushState(null, "", "#" + sec.id); } catch (err) { /* 不支持时忽略 */ }
      });
    });
  }

  function keepActiveVisible() {
    var li = items.filter(function (item) { return item.classList.contains("active"); })[0];
    var list = rail.querySelector(".rail-list");
    if (!li || !list) return;
    /* 窄屏（390）下 11 个章节只有 1 个在视口内，让当前项在横向列表里居中。
       这里不能改用 el.scrollIntoView({inline:"center", block:"nearest"})：
       它会把纵向滚动一并纳入计算，在 tab 跳转的平滑滚动途中取消整页滚动
       （实测落点从 2613 被截断到 2076）。只动横向容器的 scrollLeft，
       目标位置与 scrollIntoView({inline:"center"}) 等价。 */
    var itemRect = li.getBoundingClientRect();
    var listRect = list.getBoundingClientRect();
    var centered = itemRect.left - listRect.left + list.scrollLeft - (list.clientWidth - li.offsetWidth) / 2;
    var target = Math.max(0, Math.min(centered, list.scrollWidth - list.clientWidth));
    if (Math.abs(target - list.scrollLeft) < 1) return;
    if (list.scrollTo) list.scrollTo({ left: target, behavior: reduce ? "auto" : "smooth" });
    else list.scrollLeft = target;
  }

  function activate(el, force) {
    if (!el) return;
    var changed = currentStep !== el;
    currentStep = el;
    items.forEach(function (li) { li.classList.toggle("active", li.querySelector("a").getAttribute("data-step-id") === el.id); });
    if (changed || force) keepActiveVisible();
  }

  function renderRail(lang) {
    currentLang = lang === "zh" ? "zh" : "en";
    rail.innerHTML =
      '<ol class="rail-list">' + steps.map(function (s, i) {
        return '<li><a href="' + esc(pageHref + "#" + s.id) + '" data-step-id="' + esc(s.id) + '"><span class="rail-n">' + esc(s.getAttribute("data-story-step") || (i + 1)) + '</span>' +
          '<span class="rail-label">' + esc(labelOf(s, currentLang)) + '</span>' +
          (currentLang === "zh" && s.getAttribute("data-step-when") ? '<span class="rail-when">' + esc(s.getAttribute("data-step-when")) + '</span>' : '') + '</a></li>';
      }).join("") + '</ol>';
    items = Array.prototype.slice.call(rail.querySelectorAll(".rail-list li"));
    fill = rail.querySelector(".rail-fill"); /* 已移除，保留空值 */
    pct = rail.querySelector(".rail-pct");
    wireActive();
    activate(currentStep || steps[0], true);
  }

  function updateActive() {
    if (holdActive || !stepTops.length) return;
    /* 刚点过 tab：平滑滚动落定前不要抢高亮。滚动还在继续（scroll 事件仍来）就续期，
       最多续到 lockMax；滚动一停 240ms 后恢复正常判定。 */
    if (Date.now() < lockUntil) {
      if (Date.now() < lockMax) lockUntil = Date.now() + 240;
      return;
    }
    var y = window.scrollY + activationLine;
    var current = steps[0];
    for (var i = 0; i < steps.length; i++) {
      if (stepTops[i] <= y) current = steps[i];
    }
    if (current !== currentStep) activate(current);
  }

  function progress() {
    var v = max > 0 ? Math.min(100, Math.round(window.scrollY / max * 100)) : 100;
    if (!canScrollTimeline && fill) fill.style.transform = "scaleX(" + v / 100 + ")";
    if (pct && pct.textContent !== v + "%") pct.textContent = v + "%";
    updateActive();
  }

  function scheduleProgress() {
    if (frame) return;
    frame = window.requestAnimationFrame(function () { frame = 0; progress(); });
  }

  function measure() {
    max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    stepTops = steps.map(function (s) { return s.getBoundingClientRect().top + window.scrollY; });
    scheduleProgress();
  }

  function measureRail() {
    var head = document.querySelector(".site-head");
    activationLine = (head ? head.offsetHeight : 60) + rail.offsetHeight + 48;
    document.documentElement.style.setProperty("--rail-h", rail.offsetHeight + "px");
    measure();
  }

  function init() {
    currentLang = (document.documentElement.lang || "").indexOf("zh") === 0 ? "zh" : "en";
    measure();
    renderRail(currentLang);
    measureRail();
    window.addEventListener("scroll", scheduleProgress, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("load", measure);
    document.addEventListener("load", measure, true);
    if (window.ResizeObserver) {
      new ResizeObserver(measure).observe(document.documentElement);
      new ResizeObserver(measure).observe(document.body);
      new ResizeObserver(measureRail).observe(rail);
    }
    document.addEventListener("ce:langchange", function (e) {
      holdActive = true;
      renderRail(e.detail.lang);
      measureRail();
      progress();
    });
    var lockForLanguage = function (e) {
      if (e.target.closest && e.target.closest("[data-lang-toggle]")) holdActive = true;
    };
    document.addEventListener("pointerdown", lockForLanguage, true);
    document.addEventListener("click", lockForLanguage, true);
    var releaseActive = function () { holdActive = false; };
    document.addEventListener("wheel", releaseActive, { passive: true });
    document.addEventListener("touchmove", releaseActive, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].indexOf(e.key) >= 0) releaseActive();
    });
    if (reduceMQ && reduceMQ.addEventListener) reduceMQ.addEventListener("change", function (e) { reduce = e.matches; });
  }

  if (document.readyState !== "complete") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
