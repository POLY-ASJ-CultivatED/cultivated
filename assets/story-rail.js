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
  var reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduce = !!(reduceMQ && reduceMQ.matches);
  var canScrollTimeline = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()"));
  var pageHref = window.location.href.split("#")[0];

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function labelOf(el, lang) {
    var h = el.querySelector("h2");
    if (h) {
      var label = h.getAttribute(lang === "zh" ? "data-zh" : "data-en");
      if (label) return label.replace(/\s+/g, " ").trim();
    }
    return (el.getAttribute("data-step-label") || (h ? h.textContent : el.textContent) || "").replace(/\s+/g, " ").trim();
  }

  function wireActive() {
    items.forEach(function (li, i) {
      var a = li.querySelector("a");
      a.addEventListener("click", function () { activate(steps[i]); });
    });
  }

  function keepActiveVisible() {
    var li = items.filter(function (item) { return item.classList.contains("active"); })[0];
    var list = rail.querySelector(".rail-list");
    if (!li || !list) return;
    var listRect = list.getBoundingClientRect();
    var itemRect = li.getBoundingClientRect();
    var left = itemRect.left - listRect.left + list.scrollLeft;
    var right = left + li.offsetWidth;
    if (left < list.scrollLeft || right > list.scrollLeft + list.clientWidth) {
      var target = Math.max(0, left - (list.clientWidth - li.offsetWidth) / 2);
      if (list.scrollTo) list.scrollTo({ left: target, behavior: reduce ? "auto" : "smooth" });
      else list.scrollLeft = target;
    }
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
      '<div class="rail-top"><span>' + (currentLang === "zh" ? "阅读进度" : "Reading progress") + '</span><span class="rail-pct">0%</span></div>' +
      '<div class="rail-track"><div class="rail-fill"></div></div>' +
      '<ol class="rail-list">' + steps.map(function (s, i) {
        return '<li><a href="' + esc(pageHref + "#" + s.id) + '" data-step-id="' + esc(s.id) + '"><span class="rail-n">' + esc(s.getAttribute("data-story-step") || (i + 1)) + '</span>' +
          '<span class="rail-label">' + esc(labelOf(s, currentLang)) + '</span>' +
          (currentLang === "zh" && s.getAttribute("data-step-when") ? '<span class="rail-when">' + esc(s.getAttribute("data-step-when")) + '</span>' : '') + '</a></li>';
      }).join("") + '</ol>';
    items = Array.prototype.slice.call(rail.querySelectorAll(".rail-list li"));
    fill = rail.querySelector(".rail-fill");
    pct = rail.querySelector(".rail-pct");
    wireActive();
    activate(currentStep || steps[0], true);
  }

  function updateActive() {
    if (holdActive || !stepTops.length) return;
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
