/* 证据页次顶栏：目录吸在导航下面，横向滑动，滚到哪高亮哪 */
(function () {
  var rail = document.querySelector("[data-toc-rail]");
  if (!rail) return;
  var list = rail.querySelector(".toc-list");
  var links = Array.prototype.slice.call(rail.querySelectorAll(".toc-list a[data-toc-id]"));
  if (!list || !links.length) return;

  function blockOf(anchor) {
    var node = anchor;
    while (node && node !== document.body && node.tagName !== "SECTION") node = node.parentNode;
    return node && node.tagName === "SECTION" ? node : anchor;
  }

  var stops = [];
  for (var i = 0; i < links.length; i++) {
    var anchor = document.getElementById(links[i].getAttribute("data-toc-id"));
    if (anchor) stops.push({ link: links[i], el: blockOf(anchor) });
  }
  if (!stops.length) return;

  var head = document.querySelector(".site-head");
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var tops = [];
  var active = null;
  var frame = 0;
  var lockUntil = 0;
  var lastH = 0;

  function measure() {
    tops = stops.map(function (s) {
      return s.el.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0);
    });
    lastH = document.documentElement.scrollHeight;
    document.documentElement.style.setProperty("--rail-h", rail.offsetHeight + "px");
    schedule();
  }

  function line() {
    return (head ? head.offsetHeight : 60) + rail.offsetHeight + 40;
  }

  function center(link) {
    var li = link.parentNode;
    if (!li) return;
    var listRect = list.getBoundingClientRect();
    var liRect = li.getBoundingClientRect();
    var left = liRect.left - listRect.left + list.scrollLeft;
    var target = left - (list.clientWidth - li.offsetWidth) / 2;
    var maxLeft = list.scrollWidth - list.clientWidth;
    target = Math.max(0, Math.min(target, maxLeft));
    if (list.scrollTo) list.scrollTo({ left: target, behavior: reduce ? "auto" : "smooth" });
    else list.scrollLeft = target;
  }

  function activate(link) {
    if (!link) return;
    var moved = link !== active;
    active = link;
    /* 每次都重设一遍：别的脚本可能写进过高亮，这里负责清掉 */
    for (var i = 0; i < links.length; i++) {
      var on = links[i] === link;
      links[i].classList.toggle("on", on);
      if (on) links[i].setAttribute("aria-current", "location");
      else links[i].removeAttribute("aria-current");
    }
    if (moved) center(link);
  }

  function progress() {
    frame = 0;
    if (!tops.length) return;
    /* 图片懒加载撑高页面后，旧的位置全部作废，重量一遍 */
    if (document.documentElement.scrollHeight !== lastH) { measure(); return; }
    /* 刚点过胶囊：别让滚动监听把高亮抢回上一节 */
    if (Date.now() < lockUntil) return;
    var y = (window.pageYOffset || document.documentElement.scrollTop || 0) + line();
    var pick = stops[0];
    for (var i = 0; i < stops.length; i++) if (tops[i] <= y) pick = stops[i];
    activate(pick.link);
  }

  function schedule() {
    if (frame) return;
    frame = window.requestAnimationFrame(progress);
  }

  stops.forEach(function (s) {
    s.link.addEventListener("click", function () {
      lockUntil = Date.now() + 1000;
      activate(s.link);
    });
  });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", measure, { passive: true });
  window.addEventListener("orientationchange", measure, { passive: true });
  window.addEventListener("load", measure);
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(measure);

  measure();
})();
