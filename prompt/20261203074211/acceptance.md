# 验收

改完先自己跑这三条，全过再回报。命令都在 `/sdcard/CultivatED` 下执行。

## 1. JSON 结构

```
node -e "const a=require('./.scratch/copy-manifests/en-1.json');const bad=a.filter(x=>!x.key||!x.zh||!x.en);console.log('条数',a.length,'缺字段',bad.length)"
```

要求：条数 = 58，缺字段 = 0，每个 `zh` 和输入逐字相同。

## 2. 数字保真

把每条原文 `en` 里的数字、日期、百分比、金额抽出来，和新句子比对，必须一个不少、一个不改。

```
node -e "const a=require('./.scratch/copy-manifests/en-1.json');const t=s=>String(s).match(/\d[\d.,%]*/g)||[];const bad=a.filter(x=>t(x.en).join()!==t(x.zh).join());console.log('数字不一致',bad.length,bad.map(x=>x.key))"
```

这条只是兜底；`Number` 类不一致不一定是错，但每一条都要你能说出为什么。

## 3. 长度

新英文不超过旧英文的 1.25 倍：

```
node -e "const a=require('./.scratch/copy-manifests/en-1.json');const bad=a.filter(x=>x.en.length>Math.round(x.zh.length*1.25));console.log('超长',bad.length)"
```

## 4. 禁句抽查

口头过一遍：还有没有没主语开头的句子、冒号结尾的列举、三个名词硬堆的标题。有就回去改，不要在回报里解释「这句保留了原意」。

## 交回时写三行

1. 条数、跳过几条（跳过的列 key 和原因）。
2. 上面四条自检的实际输出。
3. 改得最像翻译的三句原文 + 你的版本（各一行）。
