/**
 * 文案规则：禁用句式与数字抽取。
 *
 * 以前这套规则只活在 check-copy.mjs 里，新工具想用就得抄一遍——
 * 抄一遍就会漂移，漂移之后两边说法不一致。现在只有这一份。
 */
export const BAD = [
  ["zh-对比", /不是[^。！？；\n<>"]{0,30}(?:而是|，是|是)/],
  ["zh-第一人称", /我们|咱们|(?<!们)我(?![国午])/],
  ["zh-不止", /不只是|不仅仅是|不光是|不止是|不靠/],
  ["zh-破折号", /——|(?<![\w\d])[—–](?![\w\d])/],
  ["zh-省略号", /…|\.\.\./],
  ["zh-含糊", /等等|之类的|或者类似|比如说|什么的/],
  ["en-对比", /\bnot\b[^.;:!?\n<>"]{0,60}?\bbut\b/i],
  ["en-否定副词", /\bnot (?:just|only|merely|a|the)\b/i],
  ["en-第一人称", /\b(I|we|We|my|My|me|Me|us|Us|our|Our)\b/],
  ["en-破折号", /(?<![\w\d])[—–](?![\w\d])/],
  ["en-省略号", /…|\.\.\./],
  ["en-含糊", /\betc\b|and so on|kind of|sort of|rather than/i]
];

// 界面固定词、栏目名、专有名词：豁免
export const EXEMPT = [
  "Our Climate", "Our Food", "Our World", "CULTIVATED",
  "关于我们", "About us", "对我们反馈", "Feedback",
  "Mission", "Level", "ASJ", "Alipay", "Leo", "Andrew", "GitHub", "Netlify",
  "QR", "CSV", "PPTX", "PPT", "PDF", "ISBN",
  "我们的理解", "我们的计划", "我们的"
];

// 抽取数字：金额、小数、百分比、日期、整数。顺序与重复都保留。
export function nums(s) {
  return (s.match(/(?:¥\s*)?\d[\d,]*(?:\.\d+)?/g) || []).map((x) => x.replace(/\s+/g, ""));
}

/** 一条文案（中英）违反的禁用句式。 */
export function badPhrases(zh, en, key = "") {
  const joined = String(zh) + " " + String(en);
  if (EXEMPT.some((e) => joined.includes(e))) return [];
  const hits = [];
  for (const [name, re] of BAD) {
    for (const [lang, text] of [["zh", String(zh)], ["en", String(en)]]) {
      const m = text.match(re);
      if (m) hits.push({ key, lang, name, match: m[0], text });
    }
  }
  return hits;
}
