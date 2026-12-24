![土豆世界 · 黄昏书房与操场上的小土豆](docs/cover.jpg)

# 土豆世界 · PotatoWorld

[English](README.md) · **简体中文** · [技术架构](docs/architecture.zh-CN.md) · [素材审查](ASSET-REVIEW.md)

床头书架上藏着一座学校。点一下，刚刚还在镜子前试衣服的小土豆，就能披着斗篷飞过整片校园。

这是我用 **Blender、Three.js r188、WebGL2 和 cannon-es** 制作的个人 3D 网站。书房里放着我喜欢的漫画和日常收藏，校园里则可以试试一拳打穿教学楼。

## 在电脑上运行

准备好 Node.js 24、npm 和支持 WebGL2 的桌面浏览器。推荐使用已开启硬件加速的 Chrome。在项目根目录打开终端，依次运行

```sh
npm ci
npm run build
npm run preview
```

打开 [本地预览](http://127.0.0.1:4173/)，点击 **进入书房**。游玩时保留终端窗口。模型和贴图需要通过本地服务加载，直接双击 HTML 文件会导致部分资源无法读取。

## 从窗边书房出发

| 黄昏 · 台灯刚亮 | 星夜 · 同一间书房 |
| --- | --- |
| [![落日照进书房](docs/screenshots/study.jpg)](docs/screenshots/study.jpg) | [![夜色中的书房](docs/screenshots/night.jpg)](docs/screenshots/night.jpg) |

按 **Tab** 选一个时段，试试雨天和不同亮度的台灯。想钻到桌子底下，或者飞到书架顶上，就点 **自由探索**。

| 书架上的学校入口 | 镜子里的小土豆 |
| --- | --- |
| [![右上方的学校模型](docs/screenshots/shelf.jpg)](docs/screenshots/shelf.jpg) | [![镜前衣橱与试穿效果](docs/screenshots/wardrobe.jpg)](docs/screenshots/wardrobe.jpg) |

1. **抽一本书。** 在「床头书架」「上层」和「岩台」之间找找，一共 45 本。点书脊抽出，再点一次打开详情。
2. **出门前换身衣服。** 在「镜子」下方点一个色块，打开衣橱。挑一顶帽子，试试不同的眼镜，记得保存。
3. **找到学校入口。** 点床头书架右上方的学校模型，也可以直接按 **Tab → 云朵学园**。进入校园后，点击画面接管鼠标。

| 电脑里的阅读记录 | 操场上的小土豆 |
| --- | --- |
| [![虚拟电脑中的书籍应用](docs/screenshots/desktop.jpg)](docs/screenshots/desktop.jpg) | [![校园跑道上的土豆](docs/screenshots/field.jpg)](docs/screenshots/field.jpg) |

第一次去校园，可以试着带一张照片回来。按 **空格** 起飞，按 **P** 定格，再按 **B** 存入相册。按 **P** 退出摄影，从 **Esc → 返回个人房间** 回到书房。打开桌上的电脑，就能在相册里看到刚才的照片。

## 薯力全开

| 从楼顶俯瞰校园 | 火箭击中教学楼 |
| --- | --- |
| [![飞过教学楼的小土豆](docs/screenshots/flight.jpg)](docs/screenshots/flight.jpg) | [![教学楼外墙和楼板飞散](docs/screenshots/impact.jpg)](docs/screenshots/impact.jpg) |

普通访客可以直接飞行和拍照。想体验撞楼、俯冲和连锁破坏，需要先在书房做一次选择。

<details>
<summary>剧透 · 如何解锁神土豆</summary>

按 **Tab → 甜品**，吃完三口甜品，触发「蚀之刻」。选择「献祭家族，换取力量」，再点「确认献祭」。这个选择会保存在当前浏览器中，**游戏内无法撤销**。如果先选择回家，之后仍可点空盘重新选择。破坏能力只在校园生效。

</details>

| 场景 | 操作 |
| --- | --- |
| 两张地图 | **WASD** 移动 · 飞行时 **Q / E** 升降 · **V** 切换视角 · **Esc** 暂停或返回 |
| 书房 | **Tab** 菜单 · 探索时 **F** 或左键互动 · **R** 落脚 · **H** 隐藏界面 |
| 校园 | **空格** 起飞或落地 · **R** 重置校园 · 滚轮缩放 |
| 神土豆 | **Shift** 加速 · **C** 俯冲 · **G** 空中翻滚 · **T** 改变体型 · **X** 查看建筑结构 |
| 战斗 | **1** 拳套 · 左键出拳 · 按住右键蓄力后松开 · **F** 踢击 · **2** 火箭炮，左键发射 |
| 摄影 | **P** 进入或退出 · **WASD / Q / E** 移动 · **J** 显隐角色 · **H** 显隐提示 · **Enter** 导出 PNG · **B** 存入相册 |

## 存档在哪里？

造型、笔记、照片、解锁进度、个人纪录和导入的音乐保存在当前浏览器中。换浏览器、换域名或从 4173 换到 5173 端口，都会看到另一份存档。离开校园后建筑复原，保存过的照片和个人纪录仍会保留。若从自由探索进入校园，回来后点继续即可重新控制角色。

## 开发与再分发

开发时运行 `npm run dev`。构建后用 `npm test` 做基础检查，或用 `npm run test:r1` 跑完整回归。地图切换、渲染、物理和测试说明见 [技术架构文档](docs/architecture.zh-CN.md)。

**素材状态**　部分内嵌美术、模型、视频和音频仍待核实授权，演示截图也包含这些素材。再分发前请查看 [素材审查记录](ASSET-REVIEW.md) 和 [第三方组件声明](public/licenses/NOTICE.txt)。项目尚未选定整体开源许可证。

## GitHub Pages

[PotatoWorld · 在线体验 / Live demo](https://lihaozhan182617-lab.github.io/PotatoWorld-Public/)

[部署工作流](.github/workflows/pages.yml) 在面向 main 的拉取请求中执行构建和静态检查。推送到 main 或在 Actions 中手动运行 main 时，检查通过后仅将 `dist/` 部署到 Pages。公开仓库本身仍可查看源码和素材。

本地先运行 `npm ci` 和 `npm run build`，再运行 `npm run check:pages` 核对入口和资源。安装桌面 Chrome 后可用 `npm run test:pages` 在模拟的 `/PotatoWorld-Public/` 下测试首页、书房、校园和返回路径。最后一项主动中断校园请求，出现 Failed to fetch 后应显示 missing map recovery PASS。

上线后从 Actions 的部署链接访问首页，进入书房并按 Tab 前往校园，刷新后按 Esc 返回书房。若需回退，撤销有问题的提交并将修复推到 main。

