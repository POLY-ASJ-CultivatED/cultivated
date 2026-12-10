# 验收

## 票面验收项

- [ ] 首页首屏文本元素 ≤4 个，两个入口差异可一句话说明
- [ ] 证据页眉标数 ≤ ⌈节数/3⌉
- [ ] 任务详情 h1 稳定，或在换任务时可被读屏感知地更新

## 机器检查（必须跑，贴真实输出）

```
node tools/check-design.mjs
node --test tools/tests/*.test.mjs
```

## 只读自检

```
git -C /sdcard/CultivatED status --porcelain site/ | head -20
```

输出里只应出现你 paths.md 列出的文件；出现别人的文件 = 失败，停下回报。

## 交回三行

1. 改了什么（文件 + 一句话）
2. 两条命令的真实输出
3. 没验证的部分
