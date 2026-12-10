自检命令（都必须在仓库根目录跑）：
1. test -f notes/perf-baseline.md && wc -l notes/perf-baseline.md   # 至少 40 行
2. git status --porcelain | grep -v '^?? notes/'    # 必须为空：除 notes/ 外没有任何改动
3. 文件里每个数字都能用末尾列出的命令复现；找不到出处的数字删掉
回报：一句话结论 + 一张每页字节表 + 5 个来源排序，不要贴大段代码。
