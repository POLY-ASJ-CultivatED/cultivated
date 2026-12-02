/* CultivatED · 前端公共小工具（全站只有这一份）
 *
 * 收进来的三样，之前都是各文件自己抄一份、且实现完全一致：
 *   esc(v)    HTML 转义。以前 7 份，其中 story-timeline.js 那份不转义单引号——
 *             往属性里插值时会被截断，等于留了个注入口子。
 *   auth()    读 window.CE.auth，两处后台页面各一份。
 *   when(iso) 把日期写成 2026.11.29 的样子，两处各一份。
 *
 * 没有收 t()：前端的取词有四种语义——查 window.CE.i18n、查 CE_CONTENT 词库、
 * 查 DICT、按 {zh,en} 对象取，各自的兜底顺序不同，合成一个会改掉部分页面的取词结果。
 * 那四份留在各自文件里，改文案时要看清是哪一种。
 *
 * 引入方式：<script src="assets/shared.js"></script> 放在其它脚本之前。
 */
(function () {
  "use strict";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function auth() {
    return window.CE && window.CE.auth;
  }

  function when(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
  }

  window.CE = window.CE || {};
  window.CE.esc = esc;
  window.CE.auth = auth;
  window.CE.when = when;

  // 老脚本直接调 esc(...) / auth() / when(...)，保留同名全局，免得改一堆调用点
  window.esc = esc;
  window.auth = auth;
  window.when = when;
})();
