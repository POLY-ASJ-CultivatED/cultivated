# 验收

## 票面验收项

- [ ] 气候页有独立结论段，位置在图片之前
- [ ] 食物页与世界页每页至少一处可视化证据
- [ ] 无素材处用带说明的占位，非假数据假图
- [ ] 所有数字可追溯到已有来源，无新编数字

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
