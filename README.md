# BGY 2001 · 初醒拿美星

从战斗力 5 开始，在南部群岛寻找走散的同学。第一场战斗前，你要选择把时间花在找装备、感知气息还是多练四十分钟。

- [项目设计总稿](docs/design/01-vision.md)记录原案、六项选择、剧情节奏和变更。
- [世界、角色与联机](docs/design/02-world.md)说明独立时间线如何容纳共同战斗。
- [序章与战斗数值](docs/design/03-prologue.md)逐项对应可运行代码。
- [工程、表现与验收](docs/design/04-production.md)列出分工、测试和待决问题。
- [回声湖 3 对 3 半自动回合制](docs/design/05-combat-art.md)是当前战斗设计基准，包含三张定稿、试玩规则与待验证的互动连招。
- [独立战斗试玩](https://bgy-lake-tactics.team-4445.chatgpt.site)需要原账号权限。[PixiJS 3 对 3 源码、美术、音效和运行步骤](pixi-echo-lake/README.md)已独立归档。下方本地启动步骤适用于单机序章。
- [原画对照表](art/README.md)连接七张原图与浏览器加载的资源。

## 在本机试玩

从仓库根目录执行 `python3 -m http.server 8080 --bind 127.0.0.1 --directory h5/dist`，打开 http://127.0.0.1:8080/ 。无需安装前端依赖。刷新将重开序章。

进入 h5 目录执行 `node check-duel.cjs` 跑战斗模拟。回到仓库根目录执行 `sha256sum -c docs/export.sha256` 核对本次导出的原始文件。以后主动修改源码后，历史清单出现差异属正常现象。

## 版本范围

单机序章导出来自 bgy-first-echo 的 0b6b6cc。h5/dist 内是直接可读的 HTML、CSS、JavaScript 和网页图片，无需编译。保留原始相对路径。未复制托管平台项目绑定、Git 元数据和临时调试页。原型只覆盖序章，设计稿包含更长的冒险规划。
