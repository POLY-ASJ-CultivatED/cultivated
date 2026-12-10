在 /sdcard/CultivatED 根目录自检：
1. node --test tools/tests/i18n-gate.test.mjs                       # 全过，至少 4 条 test
2. node --test tools/tests/*.test.mjs 2>&1 | tail -3               # 全套全过
3. git status --porcelain | grep -v '^?? prompt/' | grep -v 'i18n-gate.test.mjs'  # 必须为空
回报：一句话 + 你跑的 3 条命令的真实尾部输出。不要贴整份文件。
