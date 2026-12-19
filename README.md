# 爪爪岛 · 80 款益智游戏

**非官方版本**　由 [@woxiaohai1994](https://github.com/woxiaohai1994) 在 [spw945-netizen/Tangmao-lab](https://github.com/spw945-netizen/Tangmao-lab) 公开版 v0.9.0 基础上开发和维护。沿用上游非商业许可。

## 拉取后开始玩

安装 Node.js 22.12 或更高版本和 npm，然后运行

```sh
git clone https://github.com/woxiaohai1994/Tangmao-lab.git
cd Tangmao-lab
npm ci
npm run dev
```

打开终端显示的本机网址，首次进入先创建角色。点 **探险 → 益智游戏**，在七个分类中选游戏。手机和 iPad 请横屏使用。右上角的书本可以查看规则和家长读本，喇叭朗读本关规则。游戏进度保存在当前浏览器和访问地址下。

[图鉴](./爪爪岛逻辑游戏图鉴.html)收录 80 款游戏，共 1310 关。拿贝壳 30 关，天平找轻珠 32 关，其余各 16 关。开发入口见[游戏目录](./src/logicHall.js)、[家长读本](./src/familyNotes.js)和[开发规范](./AGENTS.md)。

- `npm run build` 生成可以直接打开的离线文件 `dist/index.html`。
- `npm run build:site` 生成网页版。运行 `npm run preview -- --outDir play --port 4188 --strictPort` 后访问 [本机小岛](http://127.0.0.1:4188/)。
- 游戏可使用设备提供的中文朗读。仓库不含私人录音、密钥或本机语音缓存。若需配音，可另开终端运行 `node voice/server.js`。macOS 也可以双击「启动爪爪岛.command」同时启动网页版和配音室。使用云端合成前请阅读[配音室说明](./voice/README.md)，相关服务可能收费。
- 运行 `npm test` 验证规则。可选的浏览器测试需要 Chrome 和 Playwright。运行 `npm install --no-save --package-lock=false playwright@1.56.1`，构建上述两个版本并启动 4188 端口的预览后，执行 `node tools/check-landscape.mjs` 和 `node tools/check-logic.mjs`。测试使用独立的浏览器存档。

## 上游项目介绍

本项目分享源码的目的仅为学习、研究与技术交流。当前版本只提供源代码，不提供成品游戏、在线试玩或运营服务。使用者需自行搭建开发环境、安装依赖并从源码编译运行。根目录的 `index.html` 是 Vite 开发入口，双击无法直接运行游戏。

《爪爪岛》用 JavaScript 和 Three.js 构建了一个 3D 海岛。家长和孩子可以一起看看钓鱼时的算术题是怎样生成的，再试着调整题目难度，用测试验证修改。

## 项目声明

- **原创内容与商业授权**　本项目的原创代码和美术素材（包括角色造型与图标）采用 [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) 非商业许可，相关权利归各自权利人所有。未经授权，禁止商业使用。如需商业合作，请事先联系相关权利人取得单独授权。
- **社区参与**　欢迎 Fork 项目，在许可范围内进行非商业二次开发，也欢迎通过 Issue 反馈问题、通过 Pull Request 提交改进。
- **版本标识**　发布修改版时，请清楚标明“非官方版本”及维护者。不得冒充《爪爪岛》官方发布，也不得利用项目名称、角色或图标暗示已获得官方认可或背书。
- **使用责任**　本项目按现状提供。在适用法律允许的范围内，使用者自行承担因 Fork、修改、编译、部署、传播或其他二次使用而产生的风险及相应责任。

## 源码导读

可以先从 [算术出题逻辑](./src/math.js) 和 [对应测试](./test/math.test.js) 入手，再看 [游戏状态与奖励](./src/game.js) 如何处理答题结果。

| 学习主题 | 相关文件 |
| --- | --- |
| 场景渲染与交互 | [world.js](./src/world.js)、[main.js](./src/main.js) |
| 昵称与标题 | [profile.js](./src/profile.js)、[title.js](./src/title.js) |
| 角色外观与模型 | [avatar.js](./src/avatar.js)、[avatarEditor.js](./src/avatarEditor.js)、[characters.js](./src/characters.js) |
| 家长设置与每日计时 | [parents.js](./src/parents.js)、[playLimit.js](./src/playLimit.js) |
| 图标与应用清单 | [public 目录](./public/) |

## 本地开发与测试

使用 Node.js 22.12+ 和 npm。在含有 `package.json` 的目录安装依赖并运行测试。

```sh
npm ci
npm test
```

调试场景或界面时，可用 `npm run dev` 启动本地开发服务器。进度、家长设置和计时数据保存在浏览器本地。请使用测试数据，分享代码或反馈问题时请勿附带个人存档、密码或密钥。

## 贡献者

- [@ball-17](https://github.com/ball-17)：修复 iPad 横屏后游戏画面可能变形的问题（[PR #1](https://github.com/spw945-netizen/Tangmao-lab/pull/1)，已合入原版）。
- [@snowdream1985](https://github.com/snowdream1985)：贡献小学一至六年级分学期题库（[PR #2](https://github.com/spw945-netizen/Tangmao-lab/pull/2)，收录至独立 Mod，未合入原版）。

## 社区 Mod

- [年级题库 Mod：功能、运行与存档说明](https://github.com/spw945-netizen/Tangmao-lab/blob/mod/grade-question-bank/MOD.md)

## 许可与再分发

上述说明用于介绍项目，具体授权范围以 [许可原文](https://polyformproject.org/licenses/noncommercial/1.0.0) 为准。再分发源码或修改版时，请附上许可原文或链接，并保留 [LICENSE](./LICENSE) 中的 `Required Notice` 和适用的第三方许可声明。

第三方组件遵循各自的许可。Three.js 和 qrcode-generator 采用 MIT 许可，详见 [THIRD_PARTY_NOTICES](./THIRD_PARTY_NOTICES)。
