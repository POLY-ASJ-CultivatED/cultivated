(function () {
  var rail = document.querySelector("[data-story-rail]");
  if (!rail) return;
  var steps = Array.prototype.slice.call(document.querySelectorAll("[data-story-step]"));
  if (!steps.length) return;
  var zh = (document.documentElement.lang || "").indexOf("zh") === 0;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function labelOf(el) { var h = el.querySelector("h2"); return (h ? h.textContent : el.textContent).replace(/\s+/g, " ").trim(); }
  rail.innerHTML =
    '<div class="rail-top"><span>' + (zh ? "阅读进度" : "Reading progress") + '</span><span class="rail-pct">0%</span></div>' +
    '<div class="rail-track"><div class="rail-fill"></div></div>' +
    '<ol class="rail-list">' + steps.map(function (s, i) {
      return '<li><a href="#' + esc(s.id) + '"><span class="rail-n">' + esc(s.getAttribute("data-story-step") || (i + 1)) + '</span>' +
        '<span class="rail-label">' + esc(s.getAttribute("data-step-label") || labelOf(s)) + '</span>' +
        (s.getAttribute("data-step-when") ? '<span class="rail-when">' + esc(s.getAttribute("data-step-when")) + '</span>' : '') + '</a></li>';
    }).join("") + '</ol>';
  var items = Array.prototype.slice.call(rail.querySelectorAll(".rail-list li"));
  var fill = rail.querySelector(".rail-fill");
  var pct = rail.querySelector(".rail-pct");
  function progress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var v = max > 0 ? Math.min(100, Math.round(window.scrollY / max * 100)) : 100;
    if (fill) fill.style.width = v + "%";
    if (pct) pct.textContent = v + "%";
  }
  function activate(el) {
    items.forEach(function (li) { li.classList.toggle("active", li.querySelector("a").getAttribute("href") === "#" + el.id); });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) activate(e.target); });
    }, { rootMargin: "-90px 0px -65% 0px", threshold: 0 });
    steps.forEach(function (s) { io.observe(s); });
  }
  window.addEventListener("scroll", progress, { passive: true });
  window.addEventListener("resize", progress);
  progress();
})();
