# 路径

## 读

- `/tmp/enb/batch1.json` —— 本批 58 条，`{ key, zh, en }`。只读这一个，别去翻别批。
- `.scratch/copy-audit/EN-VOICE.md` —— 英文语感标准，十条，带正反例。先读完再动笔。
- `site/assets/content.js` —— 只在要核对某条上下文时按 key 查，不许改。

## 写

- `.scratch/copy-manifests/en-1.json` —— 本批结果。用 write 覆盖，不追加。

## 不许碰

- `site/` 下任何文件（词表由 Lead 串行落盘，你写会被别的会话覆盖）。
- `/root/workspace/cultivated-site/`（部署副本）。
- `CHANGELOG.md`、`tools/`（这轮不是你的活）。
- `/tmp/enb/` 里的其它批次文件。
