/* 作品目录（catalogue）
 *
 * 唯一职责：给每份作品一个稳定 key，并据此解析链接。
 * 以前静态作品用 ?w=<下标> 寻址：作品页会先把上传作品编进数组再渲染，
 * 下标随上传数量整体漂移，而预览页只读静态数组，
 * 于是「有 1 份上传作品时，点第 2 张静态卡会打开错的预览」。
 *
 * 对外只暴露：keyOf / byKey / resolveUrl
 *   keyOf(work, index) → "w-3" / "up-xxx" 之类稳定字符串
 *   byKey(key, works)  → { work, index } 或 null
 *   resolveUrl(params, works) → 推荐链接（新链接用 ?k=，旧链接 ?w= 仍能解析）
 */
(function () {
  function slugify(text) {
    return String(text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  // 与作品卡上 data-slug 完全一致，评论条依赖这个值定位
  function keyOf(w, i) {
    if (!w) return "";
    if (w.slug) return w.slug;
    if (w.upId) {
      var tail = slugify(w.upId).slice(0, 30);
      return tail.length >= 2 ? "up-" + tail : "up-" + i;
    }
    return "w-" + i;
  }

  function byKey(key, works) {
    var arr = works || (window.D && window.D.works) || [];
    for (var i = 0; i < arr.length; i++) {
      if (keyOf(arr[i], i) === key) return { work: arr[i], index: i };
    }
    return null;
  }

  // 上传作品用 ?up=<id>（id 可能被截断，不能从 key 还原），静态作品用 ?k=<slug>
  function resolveUrl(w, i) {
    if (w && w.upId) {
      // 有封面或已转成翻页预览才进阅读器；都没有就直接开原文件
      if (!w.preview && !w.cover && w.href) return w.href;
      return "preview?up=" + encodeURIComponent(w.upId);
    }
    return "preview?k=" + encodeURIComponent(keyOf(w, i));
  }

  // 解析当前页面参数：k 优先，其次旧链接 w 下标，最后 up
  function resolveSearch(search, works) {
    var params = new URLSearchParams(search || location.search);
    var k = params.get("k");
    if (k) return { key: k, hit: byKey(decodeURIComponent(k), works) };
    var up = params.get("up");
    if (up) return { upId: up, hit: null };
    var w = params.get("w");
    if (w !== null) {
      var arr = works || (window.D && window.D.works) || [];
      var idx = parseInt(w, 10);
      return { legacyIndex: idx, hit: arr[idx] ? { work: arr[idx], index: idx } : null };
    }
    return { hit: null };
  }

  window.CE = window.CE || {};
  window.CE.catalogue = { keyOf: keyOf, byKey: byKey, resolveUrl: resolveUrl, resolveSearch: resolveSearch };
})();
