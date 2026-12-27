# BGY 2001 · 回声湖 3 对 3

[设计与操作说明](../docs/design/05-combat-art.md) · [私密试玩](https://bgy-lake-tactics.team-4445.chatgpt.site)

从试玩工程提交 `5795d1c95d99466ae79cc5f8fa397e328bee14a9` 导出。保留游戏原始路径与字节，省略托管平台绑定。本目录可独立运行，与旧版 `h5/dist` 单人序章分开。

## 本机运行

在仓库根目录执行以下命令，用浏览器打开 [本机试玩](http://127.0.0.1:8081/)。无需下载前端依赖。

```sh
cd pixi-echo-lake
sha256sum -c SHA256SUMS
node check.cjs
python3 -m http.server 8081 --bind 127.0.0.1 --directory dist
```

## 文件导览

| 路径 | 内容 |
| --- | --- |
| dist/index.html、game.css、game.js | 入口、指令、暂停、倍速、模式与回合调度 |
| dist/rules.js、check.cjs | 回合结算与 108 组时间步长测试 |
| dist/draw.js、atlas.js | PixiJS 场景、动画、图集坐标与特效 |
| dist/team.webp、actors.webp、extras.webp、rush.webp、kickframes.webp | 五张角色图集，共 48 格。替换素材时同步更新坐标 |
| dist/plate.webp、lake.webp、hud.webp | 战场、技能背景和界面 |
| dist/kick.webp、palm.webp、focus.webp、beam.webp、ultimate.webp | 技能演出和必杀镜头 |
| dist/audio.js | Web Audio 混音与合成音层 |
| dist/impact.wav、swish.wav、guard.wav、blast.wav | 撞击、破风、格挡、能量炮采样 |
| dist/pixi.min.js、brush.woff2 | PixiJS 8.24.0、界面字体，授权文件见同目录两个 LICENSE 文本 |

SHA256SUMS 记录本次导出的 29 个工程文件。后续开发修改文件后，按版本更新校验清单。部署静态页面时只发布 dist。手机横屏试玩，在右上角暂停菜单切换 0.25×、0.5×、1× 和 2×，可分别关闭特效和音效。
