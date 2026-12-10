# 验收

## 票面验收项

- [ ] 三页作品区结构与空态文案一致
- [ ] 三个眉标前缀统一，中英文各自合规
- [ ] 下载链与上传入口可点高度 ≥44px，不被整卡覆盖链接压住
- [ ] 覆盖链接的读屏标签互不重复
- [ ] 页头到下一板块间距不用负 margin 抵消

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
