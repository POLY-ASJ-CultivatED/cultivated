from pathlib import Path
import subprocess
from datetime import datetime, timezone, timedelta

root = Path(__file__).resolve().parents[1]

def sh(*args):
    r = subprocess.run(args, cwd=root, capture_output=True, text=True)
    return r.stdout.strip()

src = root / "reports/02-PROGRESS.md"
base = src.read_text(encoding="utf-8") if src.exists() else "# 进度\n"
now = datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d %H:%M")
head = sh("git", "rev-parse", "--short", "HEAD")
recent = sh("git", "log", "--pretty=format:| %ad %s", "--date=short", "-12")

(root / "progress.md").write_text(
    "# 项目总进度（自动生成）\n\n"
    f"> 由 GitHub Actions 定时生成 · 最近生成：{now} CST · 基线提交（不含本次）：{head}\n"
    "> 要改内容请编辑 `reports/02-PROGRESS.md`，这里会被覆盖。\n\n"
    + base
    + "\n\n---\n\n## 最近提交\n\n" + recent + "\n",
    encoding="utf-8",
)

hist = root / "reports/05-CHANGELOG-SOURCE.md"
hb = hist.read_text(encoding="utf-8") if hist.exists() else "# 变更日志\n"
full = sh("git", "log", "--pretty=format:- %ad %s", "--date=short", "-40")
(root / "CHANGELOG.md").write_text(
    hb + "\n\n## 提交记录（近 40 条）\n\n" + full + "\n", encoding="utf-8"
)
print("已生成 progress.md 和 CHANGELOG.md")
