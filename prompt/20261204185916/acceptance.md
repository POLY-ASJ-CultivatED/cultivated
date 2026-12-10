# 验收

## 票面验收项

- [ ] 挂载规则集中一处，注释写明覆盖策略
- [ ] 逐页核对入场动效数量并给清单
- [ ] 不新增无限循环动画
- [ ] 减少动态下全部关闭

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
