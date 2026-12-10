# 验收

## 票面验收项

- [ ] 桌面 hover 抬升用 token 位移、缓动取 --m-ease-*，无字面 ease
- [ ] hover 已门控触屏，点按后不残留悬停外观
- [ ] 减少动态下卡片无位移动画
- [ ] 状态胶囊在标题长短不一时右边缘对齐
- [ ] 卡片与缩略图圆角同心，无写死圆角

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
