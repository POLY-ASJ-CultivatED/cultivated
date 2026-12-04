// 站点版本号：构建号 → 对外显示版本。
// 规则（2026-12-03 起）：前 68 个构建算 0.3.0，之后每 3 个构建涨一号，
// 末位到 9 之后进位到中间位（0.3.9 → 0.4.0）。
export function buildToSemver(build) {
  const n = Number(build);
  if (!Number.isFinite(n) || n <= 68) return "0.3.0";
  const step = Math.floor((n - 69) / 3) + 1;
  return `0.${3 + Math.floor(step / 10)}.${step % 10}`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const arg of process.argv.slice(2)) {
    console.log(`${arg} → ${buildToSemver(arg)}`);
  }
}
