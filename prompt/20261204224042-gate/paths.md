读：site/assets/app.js, site/assets/style.css, tools/tests/*.test.mjs（照风格）
写：tools/tests/i18n-gate.test.mjs（仅此一个文件）

桩测样例（可直接改用，这是 Lead 已验证能跑通的形状）：
- 假 documentElement：{ lang:"en", setAttribute(k,v){attrs[k]=v;}, classList:{toggle(){}} }
- 假 document：readyState:"loading"，querySelectorAll(sel) 按选择器返回假元素数组，
  querySelector:()=>null，addEventListener 把 DOMContentLoaded 的 handler 存起来
- 假元素：[data-i18n] 用 { getAttribute:()=> "k0001", setAttribute(){}, textContent:"中文" }；
  「抛错」版把 getAttribute 改成 throw new Error("boom")
- sandbox：window(with CE_CONTENT/matchMedia/location)、setTimeout、localStorage、
  CustomEvent、IntersectionObserver、MutationObserver、navigator
- 然后 vm.runInNewContext(appSource, sandbox)，再手工调用存下的 DOMContentLoaded handler
