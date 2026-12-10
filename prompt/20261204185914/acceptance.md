# 验收

## 票面验收项

- [ ] 从成果库页可点到两个故事页，全站入链数不再为 0
- [ ] 卡片入场是一次性编排(stagger)，不是无限循环
- [ ] 减少动态下无入场位移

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
