/* 证据页次顶栏：目录吸在导航下面，横向滑动，滚到哪高亮哪 */
(function () {
  var rail = document.querySelector("[data-toc-rail]");
  if (!rail) return;
  var list = rail.querySelector(".toc-list");
  var links = Array.prototype.slice.call(rail.querySelectorAll(".toc-list a[data-toc-id]"));
  var ind = null;
  if (list && !list.querySelector(".toc-ind")) {
    ind = document.createElement("span");
    ind.className = "toc-ind";
    ind.setAttribute("aria-hidden", "true");
    ind.style.opacity = "0";
    list.appendChild(ind);
  } else if (list) {
    ind = list.querySelector(".toc-ind");
  }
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
  var pinned = null;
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
    placeInd(link);
    /* 每次都重设一遍：别的脚本可能写进过高亮，这里负责清掉 */
    for (var i = 0; i < links.length; i++) {
      var on = links[i] === link;
      links[i].classList.toggle("on", on);
      if (on) links[i].setAttribute("aria-current", "location");
      else links[i].removeAttribute("aria-current");
    }
    if (moved) center(link);
  }

  function placeInd(link) {
    if (!ind) return;
    if (!link) { ind.style.opacity = "0"; return; }
    ind.style.opacity = "";
    ind.style.transform = "translateY(" + link.offsetTop + "px)";
    ind.style.blockSize = link.offsetHeight + "px";
  }

  function progress() {
    frame = 0;
    if (!tops.length) return;
    /* 图片懒加载撑高页面后，旧的位置全部作废，重量一遍 */
    if (document.documentElement.scrollHeight !== lastH) { measure(); return; }
    var y = (window.pageYOffset || document.documentElement.scrollTop || 0) + line();
    var pick = stops[0];
    for (var i = 0; i < stops.length; i++) if (tops[i] <= y) pick = stops[i];
    /* 点了胶囊：滚动途中高亮就留在点中的那节，等画面真走到它（和自然判断一致）再交还。
       这里没有任何计时器，平滑滚动多慢都不会被抢回去。 */
    if (pinned) {
      if (pick === pinned) pinned = null;
      else { activate(pinned.link); return; }
    }
    activate(pick.link);
  }

  function schedule() {
    if (frame) return;
    frame = window.requestAnimationFrame(progress);
  }

  stops.forEach(function (s) {
    s.link.addEventListener("click", function () {
      pinned = s;
      activate(s.link);
    });
  });

  /* 人一动手（滚轮 / 触屏 / 键盘）就松手，别跟用户抢高亮 */
  ["wheel", "touchstart", "keydown"].forEach(function (ev) {
    window.addEventListener(ev, function () { pinned = null; }, { passive: true });
  });

  window.addEventListener("scroll", schedule, { passive: true });

  /* 图片加载、字体替换这类「没滚动但页面变高了」的情况也要重算，不能等下一次滚动 */
  if (window.ResizeObserver) {
    try {
      new ResizeObserver(schedule).observe(document.body);
    } catch (e) {}
  }
  window.addEventListener("resize", measure, { passive: true });
  window.addEventListener("orientationchange", measure, { passive: true });
  window.addEventListener("load", measure);
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(measure);

  measure();
})();
