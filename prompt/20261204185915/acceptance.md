# 验收

## 票面验收项

- [ ] 旧 --d-* 与旧缓动名不再被引用（最多剩一行废弃注释）
- [ ] --m-instant 除减少动态覆盖外只定义一次
- [ ] 全文无字面 ease、无字面秒数
- [ ] 逐页对比观感不变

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
